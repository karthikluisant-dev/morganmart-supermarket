import { Mail, Phone, Facebook, Instagram, Twitter } from 'lucide-react';

export default function TopBar() {
  return (
    <div className="bg-brand-600 text-white text-sm">
      <div className="container-x flex flex-wrap items-center justify-between py-2 gap-2">
        <div className="flex items-center gap-5">
          <span className="flex items-center gap-2"><Mail size={14}/> support@morganmart.gr</span>
          <span className="hidden sm:flex items-center gap-2"><Phone size={14}/> +30 210 123 4567</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="hidden md:inline">Free delivery across Athens over €40</span>
          <div className="flex items-center gap-3 opacity-90">
            <Facebook size={14}/><Instagram size={14}/><Twitter size={14}/>
          </div>
        </div>
      </div>
    </div>
  );
}
