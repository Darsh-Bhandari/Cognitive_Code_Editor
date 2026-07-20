import { Product } from './cart';

// Mock database of stock levels
const stockLevels: Record<string, number> = {
    'apple': 50,
    'banana': 10,
    'laptop': 2
};

export function checkStock(productId: string, requestedQty: number): boolean {
    return (stockLevels[productId] || 0) >= requestedQty;
}

export function updateStock(productId: string, soldQty: number) {
    if (stockLevels[productId]) {
        stockLevels[productId] -= soldQty;
    }
}