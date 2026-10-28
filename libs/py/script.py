import time
import math
import neondawn

nd = neondawn.NeonDawn("token", "http://localhost:5173/api")

names = ["SAT1", "SAT2"];
t = 0

try:
	nd.create("ND0511")
except neondawn.NeonDawnError as err:
	if err.is_name_taken:
		print("Ce nom est déjà pris")
	elif err.is_team_full:
		print("Votre équipe a déjà 10 satellites")
	elif err.is_invalid_team:
		print("Token invalide")
	else:
		print(f"Erreur {err.status} : {err.message}")
# speed = 0.001
# try:
# 	i = 0
# 	while True:
# 		i += speed
# 		satellite.set(position=(cos(i) * 2, sin(i) * 2, 0), rotation=(cos(i), sin(i), 0))
# 		if i % 2 < 0.002:
# 			print(satellite.fire())
# 		time.sleep(speed)
# except KeyboardInterrupt:
# 	pass
# except neondawn.NeonDawnError as e:
# 	print(e)
