export interface PaymentResult {
    success: boolean;
    transactionId: string;
}

export async function processPayment(amount: number, cardToken: string): Promise<PaymentResult> {
    // Simulate API latency
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    if (amount <= 0) throw new Error("Invalid amount");
    
    return {
        success: true,
        transactionId: `TXN-${Math.random().toString(36).substr(2, 9)}`
    };
}