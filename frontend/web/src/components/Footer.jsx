import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, Facebook, Instagram, Twitter, Youtube } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300 mt-20">
      <div className="container-x py-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-10 h-10 rounded-full bg-brand-500 text-white grid place-items-center font-bold">M</div>
            <div className="font-display font-bold text-white text-xl">Morgan Smart Mart</div>
          </div>
          <p className="text-sm leading-relaxed">Your neighbourhood supermarket for farm‑fresh produce, daily groceries and authentic Mediterranean staples — delivered across Greece.</p>
          <div className="flex gap-3 mt-5">
            {[Facebook, Instagram, Twitter, Youtube].map((I, i) => (
              <a key={i} className="w-9 h-9 grid place-items-center rounded-full bg-slate-800 hover:bg-brand-500 transition"><I size={16}/></a>
            ))}
          </div>
        </div>
        <div>
          <h4 className="text-white font-semibold mb-4">Quick Links</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/" className="hover:text-brand-400">Home</Link></li>
            <li><Link to="/shop" className="hover:text-brand-400">Shop</Link></li>
            <li><Link to="/services" className="hover:text-brand-400">Services</Link></li>
            <li><Link to="/contact" className="hover:text-brand-400">Contact</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-white font-semibold mb-4">Customer Care</h4>
          <ul className="space-y-2 text-sm">
            <li>Loyalty Programme</li>
            <li>Delivery & Returns</li>
            <li>FAQ</li>
            <li>Privacy Policy</li>
          </ul>
        </div>
        <div>
          <h4 className="text-white font-semibold mb-4">Get in Touch</h4>
          <ul className="space-y-3 text-sm">
            <li className="flex gap-2"><MapPin size={16} className="text-brand-400"/> 12 Ermou Street, Athens 10563, Greece</li>
            <li className="flex gap-2"><Phone size={16} className="text-brand-400"/> +30 210 123 4567</li>
            <li className="flex gap-2"><Mail size={16} className="text-brand-400"/> support@morganmart.gr</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-800">
        <div className="container-x py-5 text-center text-xs text-slate-500">© {new Date().getFullYear()} Morgan Smart Mart. All rights reserved.</div>
      </div>
    </footer>
  );
}
