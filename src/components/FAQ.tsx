import React, { useState, useEffect } from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './ui/accordion';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Search, HelpCircle, MessageCircle, Phone, Mail } from 'lucide-react';
import { projectId, publicAnonKey } from '../utils/supabase/info';

interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: string;
  order: number;
}

export function FAQ() {
  const [faqs, setFaqs] = useState<FAQItem[]>([]);
  const [filteredFaqs, setFilteredFaqs] = useState<FAQItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  useEffect(() => {
    fetchFAQs();
  }, []);

  useEffect(() => {
    filterFAQs();
  }, [faqs, searchQuery, selectedCategory]);

  const fetchFAQs = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/faq`,
        {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setFaqs(data);
      } else {
        setFaqs(generateFallbackFAQs());
      }
    } catch (error) {
      console.error('Error fetching FAQs:', error);
      setFaqs(generateFallbackFAQs());
    } finally {
      setLoading(false);
    }
  };

  const generateFallbackFAQs = (): FAQItem[] => {
    return [
      {
        id: '1',
        question: 'What time are your Sunday services?',
        answer: 'Our Sunday services are held at 9:00 AM and 11:00 AM. Both services feature the same message and worship experience. We also have a Saturday evening service at 6:00 PM for those who prefer weekend worship.',
        category: 'Services',
        order: 1
      },
      {
        id: '2',
        question: 'How can I access the teaching downloads?',
        answer: 'You can access teaching downloads by browsing our Teaching Library and clicking the download button on any teaching. Most content is freely available. Some premium content may require registration. All downloads are tracked for our records.',
        category: 'Teachings',
        order: 2
      },
      {
        id: '3',
        question: 'Do you offer childcare during services?',
        answer: 'Yes, we provide childcare for children ages 6 months to 12 years during both Sunday services. Our childcare volunteers are background-checked and trained. We also have age-appropriate programs for teenagers.',
        category: 'Services',
        order: 3
      },
      {
        id: '4',
        question: 'How can I get involved in ministry?',
        answer: 'There are many ways to get involved! You can join our worship team, volunteer for community outreach, participate in prayer ministry, or help with administrative tasks. Contact us through our contact form or speak with one of our pastors after service to learn about current opportunities.',
        category: 'Ministry',
        order: 4
      },
      {
        id: '5',
        question: 'What is the Pillars Ministry Paybill?',
        answer: 'Our Paybill number is 522533 with account number PILLARS2024. You can use mobile money services like M-Pesa or Airtel Money to contribute to our ministry work. For personal giving, you can use your phone number as the account number.',
        category: 'Giving',
        order: 5
      },
      {
        id: '6',
        question: 'Do you have Bible study groups?',
        answer: 'Yes, we have several Bible study groups that meet throughout the week. We have morning, afternoon, and evening sessions to accommodate different schedules. Groups are available for different age groups and spiritual maturity levels.',
        category: 'Teaching',
        order: 6
      },
      {
        id: '7',
        question: 'What should I expect on my first visit?',
        answer: 'We welcome you with open arms! Services typically last 1.5-2 hours and include worship, prayer, and biblical teaching. Dress is casual but respectful. Our greeters will help you find seating and answer any questions. There\'s no pressure to participate beyond what you\'re comfortable with.',
        category: 'Services',
        order: 7
      },
      {
        id: '8',
        question: 'How can I request prayer?',
        answer: 'You can request prayer through our contact form, approach our prayer team after services, or call our prayer hotline. We also have online prayer request forms available 24/7. All prayer requests are treated confidentially.',
        category: 'Prayer',
        order: 8
      },
      {
        id: '9',
        question: 'Do you perform weddings and funerals?',
        answer: 'Yes, our pastoral team performs weddings, funerals, and other ceremonial services. We require pre-marital counseling for weddings and provide grief counseling for families. Please contact our office to schedule a consultation.',
        category: 'Services',
        order: 9
      },
      {
        id: '10',
        question: 'How can I receive pastoral counseling?',
        answer: 'Pastoral counseling is available by appointment. Our pastors provide guidance on spiritual matters, marriage counseling, grief support, and life decisions. All sessions are confidential. Contact our office to schedule an appointment.',
        category: 'Ministry',
        order: 10
      }
    ];
  };

  const filterFAQs = () => {
    let filtered = [...faqs];

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(faq =>
        faq.question.toLowerCase().includes(query) ||
        faq.answer.toLowerCase().includes(query)
      );
    }

    // Category filter
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(faq => faq.category === selectedCategory);
    }

    setFilteredFaqs(filtered);
  };

  const categories = ['all', ...Array.from(new Set(faqs.map(faq => faq.category)))];

  const getCategoryColor = (category: string) => {
    switch (category.toLowerCase()) {
      case 'services':
        return 'bg-blue-100 text-blue-800 hover:bg-blue-200';
      case 'teachings':
        return 'bg-green-100 text-green-800 hover:bg-green-200';
      case 'ministry':
        return 'bg-purple-100 text-purple-800 hover:bg-purple-200';
      case 'giving':
        return 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200';
      case 'prayer':
        return 'bg-pink-100 text-pink-800 hover:bg-pink-200';
      case 'teaching':
        return 'bg-indigo-100 text-indigo-800 hover:bg-indigo-200';
      default:
        return 'bg-gray-100 text-gray-800 hover:bg-gray-200';
    }
  };

  if (loading) {
    return (
      <section className="py-16 bg-white min-h-screen">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              Frequently Asked Questions
            </h1>
            <p className="text-xl text-gray-600">
              Find answers to common questions about our ministry
            </p>
          </div>
          
          <div className="max-w-4xl mx-auto space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="animate-pulse">
                <div className="h-16 bg-gray-200 rounded-lg mb-4"></div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-8 sm:py-12 md:py-16 bg-white min-h-screen">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8 sm:mb-12">
          <div className="w-12 h-12 sm:w-16 sm:h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4 sm:mb-6">
            <HelpCircle className="w-6 h-6 sm:w-8 sm:h-8 text-blue-600" />
          </div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 mb-3 sm:mb-4 px-4">
            Frequently Asked Questions
          </h1>
          <p className="text-base sm:text-lg md:text-xl text-gray-600 max-w-3xl mx-auto px-4">
            Find answers to common questions about our ministry, services, and community
          </p>
        </div>

        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 sm:gap-8">
            {/* Sidebar */}
            <div className="lg:col-span-1 space-y-4 sm:space-y-6">
              {/* Search */}
              <Card className="border-0 shadow-md">
                <CardHeader className="pb-3 p-4 sm:p-6">
                  <CardTitle className="text-base sm:text-lg flex items-center">
                    <Search className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
                    Search FAQs
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 sm:p-6 pt-0">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <Input
                      type="text"
                      placeholder="Search questions..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10 touch-target"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Categories */}
              <Card className="border-0 shadow-md">
                <CardHeader className="pb-3 p-4 sm:p-6">
                  <CardTitle className="text-base sm:text-lg">Categories</CardTitle>
                </CardHeader>
                <CardContent className="p-4 sm:p-6 pt-0">
                  <div className="space-y-2">
                    {categories.map((category) => (
                      <Badge
                        key={category}
                        variant={selectedCategory === category ? "default" : "secondary"}
                        className={`w-full justify-center cursor-pointer py-2 px-3 text-sm touch-target ${
                          selectedCategory === category 
                            ? 'bg-blue-600 text-white hover:bg-blue-700' 
                            : getCategoryColor(category)
                        }`}
                        onClick={() => setSelectedCategory(category)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => e.key === 'Enter' && setSelectedCategory(category)}
                      >
                        {category === 'all' ? 'All Categories' : category}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Contact Support */}
              <Card className="border-0 shadow-md bg-blue-50">
                <CardHeader className="pb-3 p-4 sm:p-6">
                  <CardTitle className="text-base sm:text-lg text-blue-900">Need More Help?</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 p-4 sm:p-6 pt-0">
                  <p className="text-sm text-blue-700">
                    Can't find what you're looking for? Get in touch with us directly.
                  </p>
                  <div className="space-y-2">
                    <Button variant="outline" size="sm" className="w-full justify-start touch-target">
                      <MessageCircle className="w-4 h-4 mr-2" />
                      Send Message
                    </Button>
                    <Button variant="outline" size="sm" className="w-full justify-start">
                      <Phone className="w-4 h-4 mr-2" />
                      Call Us
                    </Button>
                    <Button variant="outline" size="sm" className="w-full justify-start">
                      <Mail className="w-4 h-4 mr-2" />
                      Email Support
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* FAQ Content */}
            <div className="lg:col-span-3">
              {filteredFaqs.length === 0 ? (
                <Card className="border-0 shadow-md">
                  <CardContent className="text-center py-12">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Search className="w-8 h-8 text-gray-400" />
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">No FAQs found</h3>
                    <p className="text-gray-600 mb-4">
                      Try adjusting your search terms or selecting a different category.
                    </p>
                    <Button onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('all');
                    }}>
                      Clear Filters
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <Card className="border-0 shadow-md">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-2xl">
                        {selectedCategory === 'all' ? 'All Questions' : `${selectedCategory} Questions`}
                      </CardTitle>
                      <Badge variant="outline">
                        {filteredFaqs.length} question{filteredFaqs.length !== 1 ? 's' : ''}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <Accordion type="single" collapsible className="w-full">
                      {filteredFaqs.map((faq) => (
                        <AccordionItem key={faq.id} value={faq.id} className="border-b">
                          <AccordionTrigger className="hover:no-underline py-6 px-4 hover:bg-gray-50 rounded-lg">
                            <div className="flex items-start text-left">
                              <div className="flex-1">
                                <div className="flex items-center mb-2">
                                  <Badge 
                                    variant="outline" 
                                    className={`mr-3 text-xs ${getCategoryColor(faq.category)}`}
                                  >
                                    {faq.category}
                                  </Badge>
                                </div>
                                <h3 className="font-semibold text-gray-900">
                                  {faq.question}
                                </h3>
                              </div>
                            </div>
                          </AccordionTrigger>
                          <AccordionContent className="px-4 pb-6">
                            <div className="bg-gray-50 rounded-lg p-4">
                              <p className="text-gray-700 leading-relaxed">
                                {faq.answer}
                              </p>
                            </div>
                          </AccordionContent>
                        </AccordionItem>
                      ))}
                    </Accordion>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="mt-16 text-center">
          <Card className="border-0 shadow-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white max-w-4xl mx-auto">
            <CardContent className="p-8">
              <h3 className="text-2xl font-bold mb-4">Still have questions?</h3>
              <p className="text-blue-100 mb-6 text-lg">
                Our team is here to help. Reach out to us and we'll get back to you as soon as possible.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button size="lg" variant="secondary" className="px-8">
                  <MessageCircle className="w-5 h-5 mr-2" />
                  Contact Us
                </Button>
                <Button size="lg" variant="outline" className="px-8 border-2 border-white text-white bg-transparent hover:bg-white hover:text-blue-600 font-semibold">
                  <Phone className="w-5 h-5 mr-2" />
                  Call Now
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}