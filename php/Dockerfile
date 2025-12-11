FROM php:8.3-fpm
# add configuration here as needed
RUN apt-get update && apt-get install -y \
    libpq-dev \
    autoconf \
    build-essential \
    && pecl install redis \
    && docker-php-ext-enable redis \
    && docker-php-ext-install pdo pdo_pgsql

WORKDIR /var/www/html