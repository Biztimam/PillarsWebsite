import React, { useState } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { 
  Copy, 
  CheckCircle, 
  Smartphone, 
  CreditCard, 
  Heart, 
  Users, 
  Building, 
  Lightbulb,
  Loader2,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { Alert, AlertDescription } from './ui/alert';
import { projectId, publicAnonKey } from '../utils/supabase/info';

export function PaybillSection() {
  const [copiedField, setCopiedField] = useState<string | null>(null);
  
  // STK Push State
  const [phoneNumber, setPhoneNumber] = useState('');
  const [amount, setAmount] = useState('');
  const [donorName, setDonorName] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [transactionId, setTransactionId] = useState<string | null>(null);
  const [transactionStatus, setTransactionStatus] = useState<'idle' | 'pending' | 'checking' | 'completed' | 'failed' | 'cancelled'>('idle');

  const paybillInfo = {
    paybill: '522533',
    tillNumber: '174379', // Add your Till number here
    accountNumber: 'PILLARS2024',
    businessName: 'Pillars Ministry',
    instructions: 'Use your phone number as account number for personal giving'
  };

  const copyToClipboard = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedField(fieldName);
      toast.success(`${fieldName} copied to clipboard!`);
      setTimeout(() => setCopiedField(null), 2000);
    }).catch(() => {
      toast.error('Failed to copy to clipboard');
    });
  };

  const givingCategories = [
    {
      icon: Heart,
      title: 'Tithes & Offerings',
      description: 'Support the general ministry operations and pastoral care',
      color: 'text-red-600 bg-red-50'
    },
    {
      icon: Building,
      title: 'Building Fund',
      description: 'Contribute to our new sanctuary construction project',
      color: 'text-blue-600 bg-blue-50'
    },
    {
      icon: Users,
      title: 'Missions Support',
      description: 'Fund evangelistic outreaches and missionary work',
      color: 'text-green-600 bg-green-50'
    },
    {
      icon: Lightbulb,
      title: 'Special Projects',
      description: 'Support community programs and special initiatives',
      color: 'text-yellow-600 bg-yellow-50'
    }
  ];

  // Handle STK Push submission
  const handleStkPush = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate inputs
    if (!phoneNumber || !amount) {
      toast.error('Please enter phone number and amount');
      return;
    }

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum < 1) {
      toast.error('Please enter a valid amount (minimum KES 1)');
      return;
    }

    setIsProcessing(true);
    setTransactionStatus('pending');

    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/mpesa/stk-push`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${publicAnonKey}`,
        },
        body: JSON.stringify({
          phoneNumber,
          amount: amountNum,
          donorName: donorName || 'Anonymous Donor'
        }),
      });

      // Check response status before parsing JSON
      if (!response.ok) {
        const contentType = response.headers.get('content-type');
        let errorMessage = 'Failed to initiate payment';
        
        if (contentType && contentType.includes('application/json')) {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
        } else {
          // Non-JSON response (likely HTML error page)
          const text = await response.text();
          console.error('Non-JSON response:', text);
          errorMessage = `Server error (${response.status}): ${response.statusText}`;
        }
        
        setTransactionStatus('failed');
        toast.error(errorMessage);
        return;
      }

      const data = await response.json();

      if (data.success) {
        setTransactionId(data.transactionId);
        toast.success('Payment prompt sent to your phone!', {
          description: 'Please enter your M-Pesa PIN to complete the transaction'
        });
        
        // Start checking transaction status
        checkTransactionStatus(data.transactionId);
      } else {
        setTransactionStatus('failed');
        toast.error(data.error || 'Failed to initiate payment');
      }
    } catch (error) {
      console.error('STK Push error:', error);
      setTransactionStatus('failed');
      toast.error('Network error. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Check transaction status
  const checkTransactionStatus = async (txnId: string) => {
    setTransactionStatus('checking');
    
    let attempts = 0;
    const maxAttempts = 20; // Check for up to 60 seconds (20 * 3s)
    
    const checkStatus = async () => {
      try {
        const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/mpesa/stk-status/${txnId}`, {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
          }
        });
        
        // Check response status before parsing JSON
        if (!response.ok) {
          console.error(`Status check failed: ${response.status} ${response.statusText}`);
          attempts++;
          if (attempts < maxAttempts) {
            setTimeout(() => checkStatus(), 3000);
          }
          return;
        }
        
        const data = await response.json();
        
        if (data.transaction) {
          const status = data.transaction.status;
          
          if (status === 'completed') {
            setTransactionStatus('completed');
            toast.success('Payment successful!', {
              description: `Receipt: ${data.transaction.mpesaReceiptNumber || 'Processing...'}`
            });
            
            // Clear form
            setPhoneNumber('');
            setAmount('');
            setDonorName('');
            return;
          } else if (status === 'failed') {
            setTransactionStatus('failed');
            toast.error('Payment failed', {
              description: data.transaction.resultDesc || 'Please try again'
            });
            return;
          } else if (status === 'cancelled') {
            setTransactionStatus('cancelled');
            toast.warning('Payment cancelled', {
              description: 'You cancelled the payment request'
            });
            return;
          }
        }
        
        // Continue checking if still pending
        attempts++;
        if (attempts < maxAttempts) {
          setTimeout(() => checkStatus(), 3000); // Check every 3 seconds
        } else {
          setTransactionStatus('pending');
          toast.info('Payment pending', {
            description: 'Taking longer than expected. Please check your phone.'
          });
        }
      } catch (error) {
        console.error('Status check error:', error);
        attempts++;
        if (attempts < maxAttempts) {
          setTimeout(() => checkStatus(), 3000);
        }
      }
    };
    
    // Start checking after 2 seconds
    setTimeout(() => checkStatus(), 2000);
  };

  const resetTransaction = () => {
    setTransactionStatus('idle');
    setTransactionId(null);
  };

  return (
    <section className="py-16 bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            Partnership in Ministry
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Join us in building God's kingdom through your faithful giving. Your partnership enables us to reach more lives with the Gospel.
          </p>
        </div>

        {/* Giving Categories */}
        <div className="mb-8">
          <div className="text-center mb-6">
            <h3 className="text-xl font-bold text-gray-900 mb-3">
              Ways to Give
            </h3>
            <p className="text-gray-600 text-sm">
              Choose how you'd like to support our ministry work
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {givingCategories.map((category, index) => {
              const IconComponent = category.icon;
              return (
                <Card key={index} className="border-0 shadow-sm hover:shadow-md transition-shadow duration-300 bg-white/90 backdrop-blur-sm">
                  <CardContent className="p-4">
                    <div className="flex items-start space-x-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${category.color}`}>
                        <IconComponent className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-gray-900 mb-1">
                          {category.title}
                        </h4>
                        <p className="text-gray-600 text-xs leading-tight">
                          {category.description}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Payment Methods Tabs */}
        <Card className="border-0 shadow-xl bg-white/90 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-center text-2xl">Choose Your Payment Method</CardTitle>
            <CardDescription className="text-center">
              Select your preferred way to give to Pillars Ministry
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="stk-push" className="w-full">
              <TabsList className="grid w-full grid-cols-3 mb-6">
                <TabsTrigger value="stk-push" className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4" />
                  <span className="hidden sm:inline">STK Push</span>
                  <span className="sm:hidden">Push</span>
                </TabsTrigger>
                <TabsTrigger value="paybill" className="flex items-center gap-2">
                  <Copy className="w-4 h-4" />
                  <span className="hidden sm:inline">Paybill/Till</span>
                  <span className="sm:hidden">Manual</span>
                </TabsTrigger>
                <TabsTrigger value="card" className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4" />
                  <span className="hidden sm:inline">Card Payment</span>
                  <span className="sm:hidden">Card</span>
                </TabsTrigger>
              </TabsList>

              {/* ========== TAB 1: STK PUSH ========== */}
              <TabsContent value="stk-push" className="space-y-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                  <div className="flex items-start gap-2">
                    <Smartphone className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <h4 className="font-semibold text-blue-900 mb-1">Instant M-Pesa Payment</h4>
                      <p className="text-sm text-blue-700">
                        Enter your M-Pesa number and amount below. You'll receive a payment prompt on your phone to complete the donation.
                      </p>
                    </div>
                  </div>
                </div>

                {transactionStatus === 'completed' && (
                  <Alert className="bg-green-50 border-green-200">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    <AlertDescription className="text-green-800">
                      Thank you for your generous donation! Your payment was successful.
                      <Button 
                        variant="link" 
                        className="text-green-700 underline ml-2 p-0 h-auto"
                        onClick={resetTransaction}
                      >
                        Make another donation
                      </Button>
                    </AlertDescription>
                  </Alert>
                )}

                {transactionStatus === 'failed' && (
                  <Alert className="bg-red-50 border-red-200">
                    <AlertCircle className="h-4 w-4 text-red-600" />
                    <AlertDescription className="text-red-800">
                      Payment failed. Please try again or use manual paybill option.
                      <Button 
                        variant="link" 
                        className="text-red-700 underline ml-2 p-0 h-auto"
                        onClick={resetTransaction}
                      >
                        Try again
                      </Button>
                    </AlertDescription>
                  </Alert>
                )}

                {transactionStatus === 'cancelled' && (
                  <Alert className="bg-yellow-50 border-yellow-200">
                    <AlertCircle className="h-4 w-4 text-yellow-600" />
                    <AlertDescription className="text-yellow-800">
                      You cancelled the payment request.
                      <Button 
                        variant="link" 
                        className="text-yellow-700 underline ml-2 p-0 h-auto"
                        onClick={resetTransaction}
                      >
                        Try again
                      </Button>
                    </AlertDescription>
                  </Alert>
                )}

                {transactionStatus === 'checking' && (
                  <Alert className="bg-blue-50 border-blue-200">
                    <Loader2 className="h-4 w-4 text-blue-600 animate-spin" />
                    <AlertDescription className="text-blue-800">
                      Waiting for payment confirmation... Please check your phone and enter your M-Pesa PIN.
                    </AlertDescription>
                  </Alert>
                )}

                <form onSubmit={handleStkPush} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="donorName">Your Name (Optional)</Label>
                    <Input
                      id="donorName"
                      type="text"
                      placeholder="e.g., John Doe"
                      value={donorName}
                      onChange={(e) => setDonorName(e.target.value)}
                      disabled={isProcessing || transactionStatus === 'checking'}
                    />
                    <p className="text-xs text-gray-500">Help us identify your donation (optional)</p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phoneNumber">M-Pesa Phone Number *</Label>
                    <Input
                      id="phoneNumber"
                      type="tel"
                      placeholder="e.g., 0712345678 or 254712345678"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      required
                      disabled={isProcessing || transactionStatus === 'checking'}
                    />
                    <p className="text-xs text-gray-500">Enter Safaricom number registered with M-Pesa</p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="amount">Amount (KES) *</Label>
                    <Input
                      id="amount"
                      type="number"
                      min="1"
                      step="1"
                      placeholder="e.g., 500"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      required
                      disabled={isProcessing || transactionStatus === 'checking'}
                    />
                    <p className="text-xs text-gray-500">Minimum amount: KES 1</p>
                  </div>

                  {/* Quick Amount Buttons */}
                  <div className="grid grid-cols-4 gap-2">
                    {[100, 500, 1000, 5000].map((quickAmount) => (
                      <Button
                        key={quickAmount}
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setAmount(quickAmount.toString())}
                        disabled={isProcessing || transactionStatus === 'checking'}
                        className="text-xs"
                      >
                        {quickAmount}
                      </Button>
                    ))}
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    size="lg"
                    disabled={isProcessing || transactionStatus === 'checking'}
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Sending Request...
                      </>
                    ) : transactionStatus === 'checking' ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Waiting for Confirmation...
                      </>
                    ) : (
                      <>
                        <Smartphone className="mr-2 h-4 w-4" />
                        Send Payment Prompt
                      </>
                    )}
                  </Button>
                </form>

                <div className="bg-gray-50 rounded-lg p-3 mt-4">
                  <p className="text-xs text-gray-600">
                    <strong>Note:</strong> After clicking the button above, you'll receive a payment prompt on your phone. 
                    Enter your M-Pesa PIN to complete the donation. The transaction usually completes within 30 seconds.
                  </p>
                </div>
              </TabsContent>

              {/* ========== TAB 2: MANUAL PAYBILL/TILL ========== */}
              <TabsContent value="paybill" className="space-y-4">
                <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
                  <div className="flex items-start gap-2">
                    <Copy className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <h4 className="font-semibold text-green-900 mb-1">Manual M-Pesa Payment</h4>
                      <p className="text-sm text-green-700">
                        Use the M-Pesa menu on your phone to send payment manually using the details below.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  {/* PayBill Option */}
                  <Card className="border-2 border-blue-200 bg-blue-50/50">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Badge className="bg-blue-600">Option 1</Badge>
                        PayBill Number
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="bg-white rounded-lg p-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-medium text-gray-700">PayBill</p>
                            <p className="text-2xl font-bold text-gray-900">{paybillInfo.paybill}</p>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => copyToClipboard(paybillInfo.paybill, 'PayBill')}
                          >
                            {copiedField === 'PayBill' ? (
                              <CheckCircle className="w-4 h-4 text-green-600" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </Button>
                        </div>
                      </div>

                      <div className="bg-white rounded-lg p-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-medium text-gray-700">Account Number</p>
                            <p className="text-lg font-bold text-gray-900">{paybillInfo.accountNumber}</p>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => copyToClipboard(paybillInfo.accountNumber, 'Account')}
                          >
                            {copiedField === 'Account' ? (
                              <CheckCircle className="w-4 h-4 text-green-600" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </Button>
                        </div>
                      </div>

                      <div className="bg-blue-100 rounded-lg p-2">
                        <p className="text-xs text-blue-800">
                          <strong>Steps:</strong> M-Pesa Menu → Lipa na M-Pesa → Pay Bill → Enter {paybillInfo.paybill} → Account: {paybillInfo.accountNumber} → Amount → PIN
                        </p>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Till Number Option */}
                  <Card className="border-2 border-green-200 bg-green-50/50">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Badge className="bg-green-600">Option 2</Badge>
                        Buy Goods (Till)
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="bg-white rounded-lg p-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-medium text-gray-700">Till Number</p>
                            <p className="text-2xl font-bold text-gray-900">{paybillInfo.tillNumber}</p>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => copyToClipboard(paybillInfo.tillNumber, 'Till')}
                          >
                            {copiedField === 'Till' ? (
                              <CheckCircle className="w-4 h-4 text-green-600" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </Button>
                        </div>
                      </div>

                      <div className="bg-white rounded-lg p-3">
                        <p className="text-sm font-medium text-gray-700 mb-1">Business Name</p>
                        <p className="text-base font-semibold text-gray-900">{paybillInfo.businessName}</p>
                      </div>

                      <div className="bg-green-100 rounded-lg p-2">
                        <p className="text-xs text-green-800">
                          <strong>Steps:</strong> M-Pesa Menu → Lipa na M-Pesa → Buy Goods and Services → Enter {paybillInfo.tillNumber} → Amount → PIN
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                  <p className="text-sm font-medium text-yellow-800 mb-1">💡 Quick Tip:</p>
                  <p className="text-xs text-yellow-700">{paybillInfo.instructions}</p>
                </div>
              </TabsContent>

              {/* ========== TAB 3: CARD PAYMENT (Placeholder) ========== */}
              <TabsContent value="card" className="space-y-4">
                <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 mb-4">
                  <div className="flex items-start gap-2">
                    <CreditCard className="w-5 h-5 text-purple-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <h4 className="font-semibold text-purple-900 mb-1">Credit/Debit Card Payment</h4>
                      <p className="text-sm text-purple-700">
                        Pay securely using your Visa, Mastercard, or other debit/credit cards.
                      </p>
                    </div>
                  </div>
                </div>

                <Card className="border-2 border-dashed border-gray-300 bg-gray-50">
                  <CardContent className="pt-6 text-center">
                    <CreditCard className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-700 mb-2">
                      Card Payment Coming Soon
                    </h3>
                    <p className="text-gray-600 mb-4 max-w-md mx-auto">
                      We're setting up secure card payment integration with Flutterwave/Pesapal. 
                      In the meantime, please use M-Pesa options above.
                    </p>
                    
                    {/* 
                      ============================================
                      INTEGRATION GUIDE FOR CARD PAYMENT GATEWAY
                      ============================================
                      
                      When you're ready to integrate Flutterwave or Pesapal:
                      
                      1. FLUTTERWAVE INTEGRATION:
                         - Install: npm install flutterwave-react-v3
                         - Get API keys from: https://dashboard.flutterwave.com
                         - Replace the placeholder below with:
                         
                         import { FlutterWaveButton, closePaymentModal } from 'flutterwave-react-v3';
                         
                         const config = {
                           public_key: 'FLWPUBK-xxxxx', // Replace with your public key
                           tx_ref: Date.now(),
                           amount: parseFloat(amount),
                           currency: 'KES',
                           payment_options: 'card,mobilemoney',
                           customer: {
                             email: customerEmail,
                             phone_number: customerPhone,
                             name: customerName,
                           },
                           customizations: {
                             title: 'Pillars Ministry Donation',
                             description: 'Partnership in Ministry',
                             logo: 'https://your-logo-url.com/logo.png',
                           },
                         };
                         
                         <FlutterWaveButton {...config} />
                      
                      2. PESAPAL INTEGRATION:
                         - Get API credentials from: https://www.pesapal.com
                         - Documentation: https://developer.pesapal.com/
                         - Create endpoint in /supabase/functions/server/pesapal.tsx
                         - Follow their React integration guide
                      
                      3. BACKEND SETUP:
                         - Create /supabase/functions/server/card-payment.tsx
                         - Add webhook endpoints for payment confirmations
                         - Store transactions in Supabase (similar to M-Pesa)
                         - Send confirmation emails to donors
                      
                      ============================================
                    */}
                    
                    <div className="bg-white rounded-lg p-4 mt-4 text-left">
                      <p className="text-sm text-gray-700 mb-2">
                        <strong>For now, you can:</strong>
                      </p>
                      <ul className="text-sm text-gray-600 space-y-1">
                        <li>✓ Use STK Push for instant payments</li>
                        <li>✓ Use PayBill/Till for manual M-Pesa</li>
                        <li>✓ Contact us for bank transfer details</li>
                      </ul>
                    </div>

                    <Button variant="outline" className="mt-4" disabled>
                      <CreditCard className="mr-2 h-4 w-4" />
                      Card Payment (Coming Soon)
                    </Button>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Bible Verse */}
        <div className="mt-16 text-center">
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-8 max-w-4xl mx-auto border border-white/20 shadow-xl">
            <blockquote className="text-2xl md:text-3xl font-light text-gray-800 mb-4 italic">
              "Each of you should give what you have decided in your heart to give, not reluctantly or under compulsion, for God loves a cheerful giver."
            </blockquote>
            <cite className="text-lg text-blue-600 font-medium">2 Corinthians 9:7</cite>
          </div>
        </div>

        {/* Contact for Questions */}
        <div className="text-center mt-8 bg-white/60 backdrop-blur-sm rounded-lg p-4">
          <p className="text-sm text-gray-600 mb-2">
            Questions about giving or need assistance with payments?
          </p>
          <Button variant="outline" size="sm">
            Contact Finance Team
          </Button>
        </div>
      </div>
    </section>
  );
}