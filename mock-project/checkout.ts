import { ShoppingCart } from './cart';
import { checkStock, updateStock } from './inventory';
import { processPayment } from './payment';

export async function executeCheckout(cart: ShoppingCart, cardToken: string, discountCode?: string) {
    const items = cart.getItems();
    let subtotal = 0;

    // Cognitive Trap: This loop does too much. It checks stock, calculates price, 
    // and applies a hidden discount logic all in one place.
    for (const item of items) {
        if (!checkStock(item.product.id, item.quantity)) {
            throw new Error(`Out of stock: ${item.product.name}`);
        }
        
        let itemTotal = item.product.price * item.quantity;
        
        // Hidden complex logic: Buy one get one free on bananas
        if (item.product.id === 'banana' && item.quantity >= 2) {
            itemTotal -= item.product.price; 
        }
        
        subtotal += itemTotal;
    }

    let finalTotal = subtotal;
    if (discountCode === 'SAVE10') {
        finalTotal *= 0.90;
    }

    const paymentResult = await processPayment(finalTotal, cardToken);

    if (paymentResult.success) {
        for (const item of items) {
            updateStock(item.product.id, item.quantity);
        }
        cart.clear();
    }

    return { total: finalTotal, txnId: paymentResult.transactionId };
}