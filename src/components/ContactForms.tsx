import React, { useState } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { MessageCircle, Facebook, Youtube, Instagram, Twitter } from 'lucide-react';
import { GeneralContactForm } from './forms/GeneralContactForm';
import { initialForms, contactInfo } from './ContactFormConstants';

export function ContactForms() {
  const [loading, setLoading] = useState(false);
  const [forms, setForms] = useState(initialForms);

  const updateForm = (formType: keyof typeof forms, updates: any) => {
    setForms(prev => ({
      ...prev,
      [formType]: { ...prev[formType], ...updates }
    }));
  };

  const resetForm = (formType: keyof typeof forms) => {
    setForms(prev => ({
      ...prev,
      [formType]: initialForms[formType]
    }));
  };

  return (
    <section className="py-8 sm:py-12 md:py-16 bg-gray-50 min-h-screen">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8 sm:mb-12">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 mb-3 sm:mb-4">
            Get in Touch
          </h1>
          <p className="text-base sm:text-lg md:text-xl text-gray-600 max-w-3xl mx-auto px-4">
            We'd love to hear from you. Reach out to us for prayer, questions, or to connect with our community.
          </p>
        </div>

        {/* Top Contact Info Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
          {contactInfo.map((info, index) => {
            const IconComponent = info.icon;
            return (
              <Card key={index} className="border-0 shadow-md hover:shadow-lg transition-shadow">
                <CardContent className="p-3 sm:p-4">
                  <div className="text-center">
                    <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center mx-auto mb-2 sm:mb-3 ${info.color}`}>
                      <IconComponent className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                    <h3 className="font-semibold text-gray-900 mb-1 sm:mb-2 text-xs sm:text-sm">{info.title}</h3>
                    {info.details.map((detail, idx) => (
                      <p key={idx} className="text-gray-600 text-[10px] sm:text-xs break-words">
                        {detail}
                      </p>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Main Content Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 sm:gap-8">
          {/* Contact Form - Takes up 3 columns */}
          <div className="lg:col-span-3">
            <Card className="border-0 shadow-xl">
              <CardHeader className="p-4 sm:p-6">
                <CardTitle className="text-xl sm:text-2xl">Contact Us</CardTitle>
                <p className="text-sm sm:text-base text-gray-600">Send us a message and we'll get back to you</p>
              </CardHeader>
              <CardContent className="p-4 sm:p-6">
                <GeneralContactForm
                  form={forms.general}
                  updateForm={(updates) => updateForm('general', updates)}
                  resetForm={() => resetForm('general')}
                  loading={loading}
                  setLoading={setLoading}
                />
              </CardContent>
            </Card>
          </div>

          {/* Sidebar - WhatsApp and Follow Us */}
          <div className="lg:col-span-1 space-y-6">
            {/* WhatsApp Section */}
            <Card className="border-0 shadow-md bg-green-50">
              <CardContent className="p-6">
                <div className="text-center">
                  <div className="w-12 h-12 bg-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                    <MessageCircle className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-2">WhatsApp</h3>
                  <p className="text-gray-600 text-sm mb-4">
                    Get quick responses to your questions
                  </p>
                  <Button 
                    className="w-full bg-green-600 hover:bg-green-700"
                    onClick={() => window.open('https://wa.me/254712345678', '_blank')}
                  >
                    Chat on WhatsApp
                  </Button>
                </div>
              </CardContent>
            </Card>
            
            {/* Follow Us Section */}
            <Card className="border-0 shadow-md">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg text-center">Follow Us</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full justify-center text-blue-600 border-blue-200 hover:bg-blue-50"
                    onClick={() => window.open('https://facebook.com', '_blank')}
                  >
                    <Facebook className="w-4 h-4 mr-2" />
                    Facebook
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full justify-center text-red-600 border-red-200 hover:bg-red-50"
                    onClick={() => window.open('https://youtube.com', '_blank')}
                  >
                    <Youtube className="w-4 h-4 mr-2" />
                    YouTube
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full justify-center text-pink-600 border-pink-200 hover:bg-pink-50"
                    onClick={() => window.open('https://instagram.com', '_blank')}
                  >
                    <Instagram className="w-4 h-4 mr-2" />
                    Instagram
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full justify-center text-blue-400 border-blue-100 hover:bg-blue-50"
                    onClick={() => window.open('https://twitter.com', '_blank')}
                  >
                    <Twitter className="w-4 h-4 mr-2" />
                    Twitter
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
}