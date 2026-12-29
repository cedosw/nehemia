package app.nehemia.media

import io.ktor.resources.Resource
import kotlin.uuid.Uuid

@Resource("/media_assets")
class MediaAssets {
    @Resource("/{id}")
    class MediaAsset(val id: Uuid, val mediaAssets: MediaAssets)
}
