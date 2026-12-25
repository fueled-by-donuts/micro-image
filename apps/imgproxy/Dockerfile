# The imgproxy behind the docs showcase. It sets no IMGPROXY_KEY and no IMGPROXY_SALT, because
# <Image> generates unsigned URLs and imgproxy refuses those once either is set. The source list
# is what keeps strangers from resizing their own images here. Its trailing slash is required.
FROM darthsim/imgproxy:v4.0.28
ENV IMGPROXY_AUTO_AVIF=true \
  IMGPROXY_AUTO_WEBP=true \
  IMGPROXY_FORMAT_QUALITY=avif=50 \
  IMGPROXY_ALLOWED_SOURCES=https://picsum.photos/ \
  IMGPROXY_ALLOW_PRIVATE_SOURCE_ADDRESSES=false
