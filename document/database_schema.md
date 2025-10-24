```mermaid    
    erDiagram
        user {
            int user_id PK
            string email UK
            string password
            enum role
            string name
            string address
            int balance
            datetime created_at
            datetime updated_at
        }
        store {
            int store_id PK
            int user_id FK, UK
            string store_name UK
            string store_description
            string store_logo_path
            int balance
            datetime created_at
            datetime updated_at
        }
        product {
            int product_id PK
            int store_id FK
            string product_name
            text description
            int price
            int stock
            string main_image_path
            datetime created_at
            datetime updated_at
            datetime deleted_at
        }
        cart_item {
            int cart_item_id PK
            int buyer_id FK
            int product_id FK
            int quantity
            datetime created_at
            datetime updated_at
        }
        category {
            int category_id PK
            string name
        }
        category_item {
            int category_id PK, FK
            int product_id PK, FK
        }
        order {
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

        user ||--|| store : "owns"
        user ||--o{ cart_item : "has"
        user ||--o{ order : "places"
        store ||--o{ product : "sells"
        store ||--o{ order : "receives"
        product ||--o{ cart_item : "is_in"
        product ||--o{ order_items : "is_in"
        product }o--o{ category_item : "has"
        category }o--o{ category_item : "categorizes"
        "order" ||--o{ order_Items : "contains"
```