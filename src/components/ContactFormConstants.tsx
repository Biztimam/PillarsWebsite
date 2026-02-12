import { Mail, Phone, MapPin, Clock, MessageCircle } from 'lucide-react';

export interface ContactInfo {
  icon: React.ComponentType<any>;
  title: string;
  details: string[];
  color: string;
}

export const contactInfo: ContactInfo[] = [
  {
    icon: Phone,
    title: 'Phone',
    details: ['+254 712 345 678', '+254 734 567 890'],
    color: 'text-green-600 bg-green-50'
  },
  {
    icon: Mail,
    title: 'Email',
    details: ['info@pillarsministry.org', 'pastor@pillarsministry.org'],
    color: 'text-blue-600 bg-blue-50'
  },
  {
    icon: MapPin,
    title: 'Location',
    details: ['123 Faith Avenue', 'Nairobi, Kenya'],
    color: 'text-red-600 bg-red-50'
  },
  {
    icon: Clock,
    title: 'Office Hours',
    details: ['Mon - Fri: 8AM - 5PM', 'Sat: 9AM - 3PM', 'Sun: After Service'],
    color: 'text-purple-600 bg-purple-50'
  }
];

export const initialForms = {
  general: {
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: ''
  },
  subscription: {
    email: '',
    name: ''
  },
  prayer: {
    name: '',
    email: '',
    phone: '',
    requestType: '',
    message: '',
    urgent: false
  },
  counseling: {
    name: '',
    email: '',
    phone: '',
    counselingType: '',
    preferredTime: '',
    message: ''
  }
};