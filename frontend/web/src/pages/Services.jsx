import { Truck, Clock, Gift, ShieldCheck, Leaf, Headphones, CreditCard, Store, Users } from 'lucide-react';

const services = [
  { I: Truck, t: 'Home Delivery', d: 'Same‑day delivery across Athens and next‑day nationwide, with real‑time order tracking.' },
  { I: Store, t: 'Click & Collect', d: 'Order online and pick up in‑store within 2 hours — skip the queue, save time.' },
  { I: Gift, t: 'Loyalty Rewards', d: 'Earn points on every euro spent and redeem them for cash back or exclusive products.' },
  { I: Leaf, t: 'Farm‑to‑Table', d: 'Direct partnerships with Greek farmers for the freshest seasonal produce daily.' },
  { I: ShieldCheck, t: 'Quality Guarantee', d: 'Every product inspected daily — not happy? Full refund, no questions asked.' },
  { I: CreditCard, t: 'Flexible Payment', d: 'Cash, card, contactless and loyalty points — pay the way that suits you.' },
  { I: Users, t: 'Corporate Orders', d: 'Dedicated account managers for offices, cafés and restaurants with bulk pricing.' },
  { I: Headphones, t: '24/7 Support', d: 'Our customer care team is always a call or message away, every day of the year.' },
  { I: Clock, t: 'Subscription Boxes', d: 'Weekly or monthly curated boxes of essentials delivered on autopilot.' }
];

export default function Services() {
  return (
    <div>
      <div className="bg-gradient-to-r from-brand-600 to-brand-500 text-white py-14">
        <div className="container-x">
          <h1 className="font-display text-4xl sm:text-5xl font-bold">Our Services</h1>
          <p className="mt-2 text-white/80">Home / Services</p>
        </div>
      </div>

      <section className="container-x py-20">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="chip">What We Offer</span>
          <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-slate-900">More Than Just A Supermarket</h2>
          <p className="mt-4 text-slate-600">From farm‑fresh groceries to flexible delivery and loyalty rewards, we make daily shopping easier, faster and more rewarding for every family across Greece.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((s, i) => (
            <div key={i} className="card p-8 group hover:border-brand-300">
              <div className="w-14 h-14 rounded-2xl bg-brand-50 text-brand-600 grid place-items-center group-hover:bg-brand-500 group-hover:text-white transition">
                <s.I size={26}/>
              </div>
              <h3 className="mt-5 font-display font-bold text-xl text-slate-900">{s.t}</h3>
              <p className="mt-2 text-slate-600 text-sm leading-relaxed">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-slate-50 py-20">
        <div className="container-x grid lg:grid-cols-2 gap-12 items-center">
          <img src="https://images.unsplash.com/photo-1579113800032-c38bd7635818?auto=format&fit=crop&w=900&q=80" alt="Delivery" className="rounded-3xl shadow-xl aspect-[4/3] object-cover w-full"/>
          <div>
            <span className="chip">How It Works</span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-slate-900">Three Simple Steps</h2>
            <div className="mt-8 space-y-5">
              {[
                { n: 1, t: 'Browse & Choose', d: 'Pick from over 1,000 products across every aisle of the store.' },
                { n: 2, t: 'Checkout Securely', d: 'Pay with card, cash on delivery or your loyalty points.' },
                { n: 3, t: 'Fast Delivery', d: 'We pack your order with care and deliver it straight to your door.' }
              ].map(x => (
                <div key={x.n} className="flex gap-5 items-start">
                  <div className="w-12 h-12 shrink-0 rounded-full bg-brand-500 text-white font-bold grid place-items-center">{x.n}</div>
                  <div>
                    <div className="font-display font-bold text-lg text-slate-900">{x.t}</div>
                    <div className="text-slate-600 text-sm">{x.d}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
