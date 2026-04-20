import { MapPin, Phone, Mail, Clock, Send } from 'lucide-react';
import { useState } from 'react';

export default function Contact() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [sent, setSent] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    setSent(true);
    setTimeout(() => setSent(false), 4000);
    setForm({ name: '', email: '', subject: '', message: '' });
  };

  return (
    <div>
      <div className="bg-gradient-to-r from-brand-600 to-brand-500 text-white py-14">
        <div className="container-x">
          <h1 className="font-display text-4xl sm:text-5xl font-bold">Contact Us</h1>
          <p className="mt-2 text-white/80">Home / Contact</p>
        </div>
      </div>

      <section className="container-x py-20">
        <div className="grid lg:grid-cols-4 gap-5 mb-14">
          {[
            { I: MapPin, t: 'Visit Us', l: ['12 Ermou Street', 'Athens 10563, Greece'] },
            { I: Phone, t: 'Call Us', l: ['+30 210 123 4567', '+30 694 555 7788'] },
            { I: Mail, t: 'Email Us', l: ['support@morganmart.gr', 'sales@morganmart.gr'] },
            { I: Clock, t: 'Working Hours', l: ['Mon – Sat: 08:00 – 22:00', 'Sunday: 09:00 – 20:00'] }
          ].map((c, i) => (
            <div key={i} className="card p-6 text-center">
              <div className="w-14 h-14 mx-auto rounded-full bg-brand-50 text-brand-600 grid place-items-center mb-4"><c.I size={22}/></div>
              <div className="font-display font-bold text-lg text-slate-900">{c.t}</div>
              {c.l.map((x, k) => <div key={k} className="text-sm text-slate-600 mt-1">{x}</div>)}
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-10 items-start">
          <div className="card overflow-hidden">
            <iframe
              title="map"
              src="https://www.openstreetmap.org/export/embed.html?bbox=23.72%2C37.97%2C23.74%2C37.98&layer=mapnik"
              className="w-full h-[480px] border-0"
              loading="lazy"
            />
          </div>

          <div className="card p-8">
            <span className="chip">Get In Touch</span>
            <h2 className="mt-3 text-3xl font-bold text-slate-900">Send us a message</h2>
            <p className="mt-2 text-slate-600 text-sm">We usually respond within a few hours on working days.</p>

            {sent && <div className="mt-5 p-3 rounded-lg bg-brand-50 text-brand-700 text-sm">Thanks! Your message has been sent.</div>}

            <form onSubmit={submit} className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Your name" className="col-span-1 px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-brand-400"/>
              <input required type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="Email address" className="col-span-1 px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-brand-400"/>
              <input required value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} placeholder="Subject" className="col-span-2 px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-brand-400"/>
              <textarea required rows="5" value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} placeholder="Your message…" className="col-span-2 px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-brand-400 resize-none"/>
              <button type="submit" className="col-span-2 btn-primary justify-center">Send Message <Send size={16}/></button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
