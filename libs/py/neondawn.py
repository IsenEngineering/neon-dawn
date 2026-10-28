from __future__ import annotations

import json
import threading
import time
import urllib.parse
from typing import Any, Callable, Literal, Self, TypedDict
import requests

# ============================================================================
# Types & Interfaces
# ============================================================================

Vector3 = tuple[float, float, float]
"""Trois nombres (x, y, z) (position, ou rotation en radians)."""

Rgb = tuple[int, int, int]
"""Couleur (rouge, vert, bleu), chaque valeur entre 0 et 255."""

ColorInput = Rgb | list[int] | str | int
"""
Couleur acceptée partout dans la lib :
- `(255, 0, 0)` ou `[255, 0, 0]`
- `"#ff0000"`, `"ff0000"`, `"#f00"`
- `0xff0000`
"""


class SatelliteData(TypedDict):
    name: str
    position: Vector3
    rotation: Vector3
    color: Rgb


class TransformUpdate(TypedDict, total=False):
    position: Vector3 | None
    rotation: Vector3 | None


class LaserHitNone(TypedDict):
    kind: Literal["none"]


class LaserHitIss(TypedDict):
    kind: Literal["iss"]


class LaserHitEarth(TypedDict):
    kind: Literal["earth"]
    lat: float
    lng: float


class LaserHitSatellite(TypedDict):
    kind: Literal["satellite"]
    team: str
    name: str


LaserHit = LaserHitNone | LaserHitIss | LaserHitEarth | LaserHitSatellite


class LaserResult(TypedDict):
    """Résultat d'un tir laser."""
    end: Vector3
    hit: LaserHit


class LiveSatellite(SatelliteData):
    """Satellite tel que vu dans le flux d'évènements."""
    team: str


# Évènements SSE
class SyncEvent(TypedDict):
    teams: dict[str, list[LiveSatellite]]


class RemoveEvent(TypedDict):
    team: str
    name: str


class PingEvent(TypedDict):
    team: str
    name: str


class LaserEvent(TypedDict):
    team: str
    name: str


class UpdateEvent(TypedDict, total=False):
    team: str
    name: str
    newName: str
    color: Rgb
    position: Vector3
    rotation: Vector3


EventName = Literal["sync", "add", "remove", "ping", "laser", "update", "open", "error"]
Handler = Callable[[Any], None]


# ============================================================================
# Exceptions & Helpers
# ============================================================================

def _parse_color(color: ColorInput) -> Rgb:
    """Convertit n'importe quel ColorInput (ou hex serveur) en tuple RGB (r, g, b)."""
    if isinstance(color, (tuple, list)) and len(color) == 3:
        return (int(color[0]), int(color[1]), int(color[2]))
    if isinstance(color, int):
        return ((color >> 16) & 255, (color >> 8) & 255, color & 255)
    if isinstance(color, str):
        s = color.lstrip("#")
        if len(s) == 3:
            s = "".join(c * 2 for c in s)
        if len(s) == 6:
            val = int(s, 16)
            return ((val >> 16) & 255, (val >> 8) & 255, val & 255)
    raise ValueError(f"Format de couleur invalide : {color}")


class NeonDawnError(Exception):
    """Erreur renvoyée par l'API NeonDawn."""

    def __init__(self, status: int, message: str):
        super().__init__(f"[{status}] {message}")
        self.status = status
        self.message = message

    @property
    def is_invalid_team(self) -> bool:
        """Token d'équipe inconnu (401)."""
        return self.status == 401

    @property
    def is_not_found(self) -> bool:
        """Satellite introuvable (404)."""
        return self.status == 404

    @property
    def is_name_taken(self) -> bool:
        """Nom déjà pris (400 à la création, 409 au renommage)."""
        return self.status == 409 or (
            self.status == 400 and ("pris" in self.message.lower() or "taken" in self.message.lower())
        )

    @property
    def is_team_full(self) -> bool:
        """Équipe pleine (10 satellites max)."""
        return self.status in (400, 403, 429) and (
            "pleine" in self.message.lower() or "10" in self.message or "max" in self.message.lower()
        )


# ============================================================================
# Classes Principales
# ============================================================================

class Satellite:
    """
    Représente un de vos satellites. Obtenu via `nd.create()`, `nd.satellite()`
    ou `nd.satellites()`. Le nom est mis à jour automatiquement après un `set_name()`.
    """

    def __init__(self, client: NeonDawn, name: str):
        self._client = client
        self.name = name

    def _encoded_name(self) -> str:
        return urllib.parse.quote(self.name, safe="")

    def set_position(self, position: Vector3) -> None:
        """Déplace le satellite à la position donnée."""
        self.set(position=position, rotation=None)

    def set_rotation(self, rotation: Vector3) -> None:
        """Oriente le satellite (radians)."""
        self.set(position=None, rotation=rotation)

    def set(self, position: Vector3 | None = None, rotation: Vector3 | None = None) -> None:
        """Position et/ou rotation en une requête."""
        body: dict[str, Any] = {}
        if position is not None:
            body["position"] = list(position)
        if rotation is not None:
            body["rotation"] = list(rotation)
        self._client.request("PATCH", f"/{self._encoded_name()}/controller", body)

    def set_color(self, color: ColorInput) -> None:
        """Change la couleur. Accepte `(r,g,b)`, `"#ff0000"`, `0xff0000`..."""
        rgb = _parse_color(color)
        self._client.request("PATCH", f"/{self._encoded_name()}/customize", {"color": list(rgb)})

    def set_name(self, new_name: str) -> None:
        """Renomme le satellite."""
        self._client.request("PATCH", f"/{self._encoded_name()}/customize", {"name": new_name})
        self.name = new_name

    def ping(self) -> None:
        """Fait pulser la LED du satellite."""
        self._client.request("GET", f"/{self._encoded_name()}/ping")

    def fire(self) -> LaserResult:
        """Tire un laser droit devant. Renvoie ce qui a été touché."""
        return self._client.request("POST", f"/{self._encoded_name()}/laser")

    def delete(self) -> None:
        """Supprime définitivement le satellite."""
        self._client.request("DELETE", f"/{self._encoded_name()}")

    def __repr__(self) -> str:
        return f"<Satellite name={self.name!r}>"


class NeonDawn:
    """Client principal pour interagir avec la simulation NeonDawn."""

    def __init__(
        self,
        token: str,
        base_url: str = "http://localhost:3000",
        session: requests.Session | None = None,
    ):
        """
        :param token: Token secret de votre équipe.
        :param base_url: URL de base du serveur.
        :param session: Session requests personnalisée (pour les tests, proxys...).
        """
        self._token = token
        self._base = base_url.rstrip("/")
        self._session = session or requests.Session()

        self._handlers: dict[str, set[Handler]] = {}
        self._sse_thread: threading.Thread | None = None
        self._stop_sse = threading.Event()
        self._lock = threading.Lock()

    # ------------------------------- Satellites -------------------------------

    def create(self, name: str) -> Satellite:
        """Crée un satellite (max 10 par équipe). Position initiale [0,0,0], blanc."""
        encoded = urllib.parse.quote(name, safe="")
        self.request("POST", f"/{encoded}")
        return Satellite(self, name)

    def satellite(self, name: str) -> Satellite:
        """Récupère un handle sur un satellite existant (sans appel réseau)."""
        return Satellite(self, name)

    def list(self) -> list[SatelliteData]:
        """Liste les données de tous les satellites de l'équipe."""
        return self.request("GET", "")

    def satellites(self) -> list[Satellite]:
        """Liste les satellites de l'équipe sous forme de handles utilisables."""
        return [Satellite(self, s["name"]) for s in self.list()]

    def bulk_set(self, updates: dict[str, TransformUpdate]) -> None:
        """
        Déplace/oriente plusieurs satellites en une requête.
        Tout ou rien : si un satellite n'existe pas, aucun n'est modifié.
        """
        self.request("PATCH", "/controller", updates)

    # -------------------------------- Évènements ------------------------------

    def add_event_listener(self, event: EventName, handler: Handler) -> Callable[[], None]:
        """
        Écoute un évènement de la simulation. La connexion SSE s'ouvre au premier
        abonnement et se ferme quand il n'y a plus d'abonné.
        Renvoie une fonction pour se désabonner.
        """
        with self._lock:
            if event not in self._handlers:
                self._handlers[event] = set()
            self._handlers[event].add(handler)
            self._connect()

        return lambda: self.remove_event_listener(event, handler)

    def add_once_event(self, event: EventName, handler: Handler) -> Callable[[], None]:
        """Comme `on`, mais ne se déclenche qu'une fois."""
        def wrapper(payload: Any) -> None:
            off()
            handler(payload)

        off = self.add_event_listener(event, wrapper)
        return off

    def remove_event_listener(self, event: EventName, handler: Handler) -> None:
        """Se désabonne d'un évènement."""
        with self._lock:
            if event in self._handlers:
                self._handlers[event].discard(handler)
            if not any(len(s) > 0 for s in self._handlers.values()):
                self.stop_listening()

    def stop_listening(self) -> None:
        """Ferme la connexion SSE."""
        self._stop_sse.set()
        self._sse_thread = None

    def dispose(self) -> None:
        """Ferme tout (supprime les abonnements, ferme le SSE et la session HTTP)."""
        with self._lock:
            self._handlers.clear()
            self.stop_listening()
        self._session.close()

    on = add_event_listener
    once = add_once_event
    off = remove_event_listener

    # --------------------------------- Interne --------------------------------

    def request(self, method: str, path: str, body: Any | None = None) -> Any:
        """@internal Effectue une requête HTTP vers le serveur."""
        url = f"{self._base}/{self._token}{path}"
        resp = self._session.request(method, url, json=body if body is not None else None)

        text = resp.text
        if not resp.ok:
            raise NeonDawnError(resp.status_code, text or resp.reason)

        content_type = resp.headers.get("content-type", "")
        if "application/json" in content_type and text:
            return resp.json()
        return None

    def _emit(self, event: EventName, payload: Any = None) -> None:
        with self._lock:
            handlers = list(self._handlers.get(event, ()))
        for h in handlers:
            try:
                h(payload)
            except Exception as e:
                print(f"[NeonDawn] Erreur dans le handler '{event}': {e}")

    def _connect(self) -> None:
        if self._sse_thread is not None and self._sse_thread.is_alive():
            return
        self._stop_sse.clear()
        self._sse_thread = threading.Thread(target=self._sse_loop, daemon=True)
        self._sse_thread.start()

    def _sse_loop(self) -> None:
        url = f"{self._base}/events"
        headers = {"Accept": "text/event-stream"}

        while not self._stop_sse.is_set():
            try:
                with self._session.get(url, headers=headers, stream=True, timeout=(5, None)) as resp:
                    if not resp.ok:
                        self._emit("error", NeonDawnError(resp.status_code, resp.text))
                        time.sleep(3)
                        continue

                    self._emit("open", None)
                    data_lines: list[str] = []

                    for raw_line in resp.iter_lines(decode_unicode=True):
                        if self._stop_sse.is_set():
                            break

                        if not raw_line:  # Fin du message SSE
                            if data_lines:
                                raw_data = "\n".join(data_lines)
                                data_lines.clear()
                                try:
                                    batch = json.loads(raw_data)
                                    if isinstance(batch, list):
                                        for ev in batch:
                                            self._dispatch(ev)
                                except json.JSONDecodeError:
                                    pass
                            continue

                        if raw_line.startswith(":"):
                            continue

                        if ":" in raw_line:
                            field, value = raw_line.split(":", 1)
                            value = value.lstrip(" ")
                        else:
                            field, value = raw_line, ""

                        if field == "data":
                            data_lines.append(value)

            except Exception as exc:
                if not self._stop_sse.is_set():
                    self._emit("error", exc)
                    time.sleep(3)

    def _dispatch(self, ev: list[Any]) -> None:
        if not ev:
            return
        ev_type, *a = ev

        if ev_type == "s":
            teams: dict[str, list[LiveSatellite]] = {}
            for team, sats in a[0]:
                teams[team] = [
                    {
                        "team": team,
                        "name": name,
                        "position": tuple(position),
                        "rotation": tuple(rotation),
                        "color": _parse_color(color),
                    }
                    for name, position, rotation, color in sats
                ]
            self._emit("sync", {"teams": teams})

        elif ev_type == "a":
            team, name, position, rotation, color = a
            self._emit(
                "add",
                {
                    "team": team,
                    "name": name,
                    "position": tuple(position),
                    "rotation": tuple(rotation),
                    "color": _parse_color(color),
                },
            )

        elif ev_type == "r":
            self._emit("remove", {"team": a[0], "name": a[1]})

        elif ev_type == "p":
            self._emit("ping", {"team": a[0], "name": a[1]})

        elif ev_type == "l":
            self._emit("laser", {"team": a[0], "name": a[1]})

        elif ev_type == "u":
            team, name, new_name, color, position, rotation = a
            payload: UpdateEvent = {"team": team, "name": name}
            if new_name is not None:
                payload["newName"] = new_name
            if color is not None:
                payload["color"] = _parse_color(color)
            if position is not None:
                payload["position"] = tuple(position)
            if rotation is not None:
                payload["rotation"] = tuple(rotation)
            self._emit("update", payload)

    # Support du context manager (`with NeonDawn(...) as nd:`)
    def __enter__(self) -> Self:
        return self

    def __exit__(self, exc_type: object, exc_val: object, exc_tb: object) -> None:
        self.dispose()
