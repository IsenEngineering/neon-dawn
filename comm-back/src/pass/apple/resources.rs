use anyhow::Result;
use pkpass::resource::{
    self, Resource,
    Version::{Size2X, Size3X},
};
use tokio::task::JoinSet;

use super::pass_path;

pub(super) async fn load_resources() -> Result<Vec<Resource>> {
    let (bg2x, bg3x, icon2x, icon3x, logo2x, logo3x) = tokio::join!(
        tokio::fs::File::open(pass_path("background@2x.png")),
        tokio::fs::File::open(pass_path("background@3x.png")),
        tokio::fs::File::open(pass_path("icon@2x.png")),
        tokio::fs::File::open(pass_path("icon@3x.png")),
        tokio::fs::File::open(pass_path("logo@2x.png")),
        tokio::fs::File::open(pass_path("logo@3x.png"))
    );

    let files = [
        (resource::Type::Background(Size2X), bg2x),
        (resource::Type::Background(Size3X), bg3x),
        (resource::Type::Logo(Size2X), logo2x),
        (resource::Type::Logo(Size3X), logo3x),
        (resource::Type::Icon(Size2X), icon2x),
        (resource::Type::Icon(Size3X), icon3x),
    ];

    let mut handles = JoinSet::new();
    for (resource_type, file) in files.into_iter() {
        let mut file = file?.into_std().await;
        handles.spawn_blocking(move || {
            let mut resource = Resource::new(resource_type);

            match std::io::copy(&mut file, &mut resource) {
                Ok(_) => Some(resource),
                Err(_) => None,
            }
        });
    }

    Ok(handles
        .join_all()
        .await
        .into_iter()
        .filter_map(|h| h)
        .collect())
}
