export interface Product {
    id: string;
    name: string;
    price: number;
}

export class ShoppingCart {
    private items: Map<string, { product: Product; quantity: number }> = new Map();

    addItem(product: Product, quantity: number = 1) {
        const existing = this.items.get(product.id);
        if (existing) {
            existing.quantity += quantity;
        } else {
            this.items.set(product.id, { product, quantity });
        }
    }

    getItems() {
        return Array.from(this.items.values());
    }
    
    clear() {
        this.items.clear();
    }
}