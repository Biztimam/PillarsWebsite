// M-Pesa Daraja API Integration for Pillars Ministry
// This module handles M-Pesa STK Push (Lipa Na M-Pesa Online) payments

interface MpesaConfig {
  consumerKey: string;
  consumerSecret: string;
  businessShortCode: string;
  passkey: string;
  callbackUrl: string;
  environment: 'sandbox' | 'production';
}

interface StkPushRequest {
  amount: number;
  phoneNumber: string;
  accountReference: string;
  transactionDesc: string;
}

interface StkPushResponse {
  MerchantRequestID: string;
  CheckoutRequestID: string;
  ResponseCode: string;
  ResponseDescription: string;
  CustomerMessage: string;
}

interface StkPushCallback {
  MerchantRequestID: string;
  CheckoutRequestID: string;
  ResultCode: number;
  ResultDesc: string;
  CallbackMetadata?: {
    Item: Array<{
      Name: string;
      Value: string | number;
    }>;
  };
}

// Get M-Pesa configuration from environment variables
function getMpesaConfig(): MpesaConfig {
  const environment = (Deno.env.get('MPESA_ENVIRONMENT') || 'sandbox') as 'sandbox' | 'production';
  
  return {
    consumerKey: Deno.env.get('MPESA_CONSUMER_KEY') || '',
    consumerSecret: Deno.env.get('MPESA_CONSUMER_SECRET') || '',
    businessShortCode: Deno.env.get('MPESA_BUSINESS_SHORTCODE') || '',
    passkey: Deno.env.get('MPESA_PASSKEY') || '',
    callbackUrl: Deno.env.get('MPESA_CALLBACK_URL') || '',
    environment
  };
}

// Get M-Pesa API base URL based on environment
function getApiBaseUrl(environment: 'sandbox' | 'production'): string {
  return environment === 'production'
    ? 'https://api.safaricom.co.ke'
    : 'https://sandbox.safaricom.co.ke';
}

// Generate OAuth access token
async function getAccessToken(): Promise<string> {
  const config = getMpesaConfig();
  const baseUrl = getApiBaseUrl(config.environment);
  
  const auth = btoa(`${config.consumerKey}:${config.consumerSecret}`);
  
  const response = await fetch(`${baseUrl}/oauth/v1/generate?grant_type=client_credentials`, {
    method: 'GET',
    headers: {
      'Authorization': `Basic ${auth}`
    }
  });
  
  if (!response.ok) {
    throw new Error(`Failed to get access token: ${response.statusText}`);
  }
  
  const data = await response.json();
  return data.access_token;
}

// Generate password for STK Push
function generatePassword(shortCode: string, passkey: string, timestamp: string): string {
  const str = `${shortCode}${passkey}${timestamp}`;
  return btoa(str);
}

// Format phone number to required format (254XXXXXXXXX)
function formatPhoneNumber(phone: string): string {
  // Remove any spaces, dashes, or plus signs
  let cleaned = phone.replace(/[\s\-+]/g, '');
  
  // If starts with 0, replace with 254
  if (cleaned.startsWith('0')) {
    cleaned = '254' + cleaned.substring(1);
  }
  
  // If doesn't start with 254, add it
  if (!cleaned.startsWith('254')) {
    cleaned = '254' + cleaned;
  }
  
  return cleaned;
}

// Initiate STK Push
export async function initiateStkPush(request: StkPushRequest): Promise<StkPushResponse> {
  try {
    const config = getMpesaConfig();
    const baseUrl = getApiBaseUrl(config.environment);
    
    // Validate configuration
    if (!config.consumerKey || !config.consumerSecret || !config.businessShortCode || !config.passkey) {
      throw new Error('M-Pesa configuration is incomplete. Please check environment variables.');
    }
    
    // Get access token
    const accessToken = await getAccessToken();
    
    // Generate timestamp
    const timestamp = new Date().toISOString().replace(/[^0-9]/g, '').slice(0, 14);
    
    // Generate password
    const password = generatePassword(config.businessShortCode, config.passkey, timestamp);
    
    // Format phone number
    const phoneNumber = formatPhoneNumber(request.phoneNumber);
    
    // Prepare request body
    const requestBody = {
      BusinessShortCode: config.businessShortCode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: 'CustomerPayBillOnline',
      Amount: Math.round(request.amount), // Ensure amount is an integer
      PartyA: phoneNumber,
      PartyB: config.businessShortCode,
      PhoneNumber: phoneNumber,
      CallBackURL: config.callbackUrl,
      AccountReference: request.accountReference,
      TransactionDesc: request.transactionDesc
    };
    
    console.log('Initiating STK Push:', {
      phoneNumber,
      amount: request.amount,
      accountReference: request.accountReference
    });
    
    // Make API request
    const response = await fetch(`${baseUrl}/mpesa/stkpush/v1/processrequest`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestBody)
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('STK Push failed:', errorText);
      throw new Error(`STK Push request failed: ${response.statusText}`);
    }
    
    const data = await response.json();
    
    console.log('STK Push initiated successfully:', {
      MerchantRequestID: data.MerchantRequestID,
      CheckoutRequestID: data.CheckoutRequestID,
      ResponseCode: data.ResponseCode
    });
    
    return data;
  } catch (error) {
    console.error('Error initiating STK Push:', error);
    throw error;
  }
}

// Query STK Push transaction status
export async function queryStkPushStatus(checkoutRequestId: string): Promise<any> {
  try {
    const config = getMpesaConfig();
    const baseUrl = getApiBaseUrl(config.environment);
    
    // Get access token
    const accessToken = await getAccessToken();
    
    // Generate timestamp
    const timestamp = new Date().toISOString().replace(/[^0-9]/g, '').slice(0, 14);
    
    // Generate password
    const password = generatePassword(config.businessShortCode, config.passkey, timestamp);
    
    // Prepare request body
    const requestBody = {
      BusinessShortCode: config.businessShortCode,
      Password: password,
      Timestamp: timestamp,
      CheckoutRequestID: checkoutRequestId
    };
    
    console.log('Querying STK Push status:', checkoutRequestId);
    
    // Make API request
    const response = await fetch(`${baseUrl}/mpesa/stkpushquery/v1/query`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestBody)
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('STK Push query failed:', errorText);
      throw new Error(`STK Push query failed: ${response.statusText}`);
    }
    
    const data = await response.json();
    
    console.log('STK Push status:', {
      CheckoutRequestID: checkoutRequestId,
      ResultCode: data.ResultCode,
      ResultDesc: data.ResultDesc
    });
    
    return data;
  } catch (error) {
    console.error('Error querying STK Push status:', error);
    throw error;
  }
}

// Handle M-Pesa callback
export async function handleMpesaCallback(callback: StkPushCallback): Promise<void> {
  try {
    console.log('M-Pesa callback received:', {
      MerchantRequestID: callback.MerchantRequestID,
      CheckoutRequestID: callback.CheckoutRequestID,
      ResultCode: callback.ResultCode,
      ResultDesc: callback.ResultDesc
    });
    
    // Extract transaction details from callback metadata
    if (callback.ResultCode === 0 && callback.CallbackMetadata) {
      const metadata = callback.CallbackMetadata.Item;
      
      const amount = metadata.find(item => item.Name === 'Amount')?.Value;
      const mpesaReceiptNumber = metadata.find(item => item.Name === 'MpesaReceiptNumber')?.Value;
      const transactionDate = metadata.find(item => item.Name === 'TransactionDate')?.Value;
      const phoneNumber = metadata.find(item => item.Name === 'PhoneNumber')?.Value;
      
      console.log('Payment successful:', {
        amount,
        mpesaReceiptNumber,
        transactionDate,
        phoneNumber
      });
      
      // TODO: Store transaction in database
      // TODO: Send confirmation email/SMS
      // TODO: Update donation/subscription status
    } else {
      console.log('Payment failed or cancelled:', callback.ResultDesc);
      
      // TODO: Update transaction status as failed
      // TODO: Notify user of failure
    }
  } catch (error) {
    console.error('Error handling M-Pesa callback:', error);
    throw error;
  }
}

// Validate M-Pesa phone number
export function validateMpesaPhoneNumber(phone: string): boolean {
  const formatted = formatPhoneNumber(phone);
  // Kenyan phone numbers should be 12 digits starting with 254
  return /^254[17]\d{8}$/.test(formatted);
}

// Format amount for display
export function formatAmount(amount: number): string {
  return `KES ${amount.toFixed(2)}`;
}
