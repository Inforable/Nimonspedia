```mermaid    
    erDiagram
        users {
            int user_id PK
            string email UK
            string password
            enum role
            string name
            string address
            int balance
            string photo_profile
            datetime created_at
            datetime updated_at
        }
        stores {
            int store_id PK
            int user_id FK "UK"
            string store_name UK
            string store_description
            string store_logo_path
            int balance
            datetime created_at
            datetime updated_at
        }
        products {
            int product_id PK
            int store_id FK
            string product_name
            text description
            int price
            int stock
            text keywords
            tsvector search_vector "Generated"
            datetime created_at
            datetime updated_at
            datetime deleted_at
        }
        product_images {
            int image_id PK
            int product_id FK
            string image_path
            boolean is_primary
            int sort_order
            datetime created_at
            datetime updated_at
            datetime deleted_at
        }
        cart_items {
            int cart_item_id PK
            int buyer_id FK
            int product_id FK
            int quantity
            datetime created_at
            datetime updated_at
        }
        categories {
            int category_id PK
            string name UK
        }
        category_items {
            int category_id PK "FK"
            int product_id PK "FK"
        }
        orders {
            int order_id PK
            int buyer_id FK
            int store_id FK
            int total_price
            string shipping_address
            enum status
            text reject_reason
            datetime confirmed_at
            datetime delivery_time
            datetime received_at
            datetime created_at
        }
        order_items {
            int order_item_id PK
            int order_id FK
            int product_id FK
            int quantity
            int price_at_order
            int subtotal
        }
        auctions {
            int auction_id PK
            int product_id FK
            int starting_price
            int current_price
            int min_increment
            int quantity
            datetime start_time
            datetime end_time
            enum status
            int winner_id FK
            datetime created_at
        }
        auction_bids {
            int bid_id PK
            int auction_id FK
            int bidder_id FK
            int bid_amount
            datetime bid_time
        }
        chat_rooms {
            int room_id PK
            int store_id FK
            int buyer_id FK
            datetime last_message_at
            datetime created_at
            datetime updated_at
        }
        chat_messages {
            int message_id PK
            int room_id FK
            int sender_id FK
            enum message_type
            text content
            int product_id FK
            datetime read_at
            datetime created_at
            datetime updated_at
            datetime deleted_at
        }
        push_subscriptions {
            int subscription_id PK
            int user_id FK
            text endpoint
            text p256dh_key
            text auth_key
            datetime created_at
        }
        push_preferences {
            int user_id PK "FK"
            boolean chat_enabled
            boolean auction_enabled
            boolean order_enabled
            datetime updated_at
        }
        user_feature_access {
            int access_id PK
            int user_id FK
            enum feature_name
            boolean is_enabled
            text reason
            datetime updated_at
        }
        reviews {
            int review_id PK
            int order_id FK "UK"
            int product_id FK
            int buyer_id FK
            int rating
            text comment
            text seller_reply
            boolean is_hidden
            datetime created_at
            datetime updated_at
        }
        review_images {
            int image_id PK
            int review_id FK
            string image_path
            datetime created_at
        }
        payments {
            int payment_id PK
            int user_id FK
            string external_id UK
            int order_id FK
            int amount
            enum payment_type
            enum status
            string payment_method
            string payment_url
            jsonb raw_response
            datetime paid_at
            datetime created_at
            datetime updated_at
        }

        users ||--o| stores : "owns"
        users ||--o{ cart_items : "has"
        users ||--o{ orders : "places"
        users ||--o{ auction_bids : "places"
        users ||--o{ chat_messages : "sends"
        users ||--o{ push_subscriptions : "has"
        users ||--|| push_preferences : "sets"
        users ||--o{ user_feature_access : "has permissions"
        users ||--o{ payments : "makes"
        users ||--o{ reviews : "writes"

        stores ||--o{ products : "sells"
        stores ||--o{ orders : "receives"
        stores ||--o{ chat_rooms : "participates"

        products ||--o{ product_images : "has"
        products ||--o{ cart_items : "is_in"
        products ||--o{ order_items : "is_in"
        products }o--o{ category_items : "has"
        products ||--o{ auctions : "auctioned_as"
        products ||--o{ chat_messages : "referenced_in"
        products ||--o{ reviews : "reviewed_in"

        categories }o--o{ category_items : "categorizes"

        orders ||--o{ order_items : "contains"
        orders ||--o| reviews : "has"
        orders ||--o{ payments : "paid_by"

        auctions ||--o{ auction_bids : "has"
        auctions }o--|| users : "won_by"

        chat_rooms ||--o{ chat_messages : "contains"
        chat_rooms }o--|| users : "buyer"
        chat_rooms }o--|| stores : "store"

        reviews ||--o{ review_images : "has"
```