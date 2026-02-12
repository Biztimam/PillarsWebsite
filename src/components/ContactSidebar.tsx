import React from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { MessageCircle, Phone, Mail } from 'lucide-react';
import { contactInfo } from './ContactFormConstants';

export function ContactSidebar() {
  return (
    <div className="lg:col-span-1 space-y-6">
      {/* Contact Details */}
      {contactInfo.map((info, index) => {
        const IconComponent = info.icon;
        return (
          <Card key={index} className="border-0 shadow-md hover:shadow-lg transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-start space-x-4">
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${info.color}`}>
                  <IconComponent className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">{info.title}</h3>
                  {info.details.map((detail, idx) => (
                    <p key={idx} className="text-gray-600 text-sm">
                      {detail}
                    </p>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}

      {/* WhatsApp Integration */}
      <Card className="border-0 shadow-md bg-green-50">
        <CardContent className="p-6">
          <div className="text-center">
            <div className="w-16 h-16 bg-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <MessageCircle className="w-8 h-8 text-white" />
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

      {/* Social Media */}
      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle className="text-lg">Follow Us</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" size="sm" className="justify-start">
              Facebook
            </Button>
            <Button variant="outline" size="sm" className="justify-start">
              YouTube
            </Button>
            <Button variant="outline" size="sm" className="justify-start">
              Instagram
            </Button>
            <Button variant="outline" size="sm" className="justify-start">
              Twitter
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}