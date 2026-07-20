import { ShoppingCart } from './cart';
import { executeCheckout } from './checkout';

async function runTest() {
    const cart = new ShoppingCart();
    
    // Add items to cart
    cart.addItem({ id: 'apple', name: 'Apple', price: 1.50 }, 3);
    cart.addItem({ id: 'banana', name: 'Banana', price: 0.75 }, 4); // Triggers BOGO
    cart.addItem({ id: 'laptop', name: 'Laptop', price: 999.99 }, 1);
    
    try {
        const result = await executeCheckout(
            cart, 
            'card_token_123', 
            'SAVE10' // Applies 10% discount
        );
        
        console.log('Checkout successful!', result);
    } catch (error) {
        console.error('Checkout failed:', error);
    }
}

runTest();