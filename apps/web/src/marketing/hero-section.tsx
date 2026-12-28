import { ArrowDownRight, ArrowUpRight, BellRing, Check, Clock3, ReceiptIndianRupee, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import posPreview from './assets/pos-dashboard.webp';

const restaurantHero = '/marketing/hero-restaurant.webp';

export function HeroSection() {
  return <section className="marketing-hero" id="top" aria-labelledby="hero-title">
    <img className="marketing-hero-photo" src={restaurantHero} alt="Warm, softly lit restaurant interior with forest-green seating" fetchPriority="high" />
    <div className="marketing-hero-shade" aria-hidden="true" />
    <div className="marketing-container marketing-hero-inner">
      <div className="marketing-hero-copy">
        <div className="marketing-hero-eyebrow"><span><Sparkles size={14}/></span> MADE FOR THE RHYTHM OF HOSPITALITY</div>
        <h1 id="hero-title">Great restaurants deserve <em>exceptional technology.</em></h1>
        <p className="marketing-hero-description">One powerful platform to manage every order, every table and every outlet.</p>
        <div className="marketing-hero-actions">
          <Link className="marketing-button marketing-button-accent" to="/register">Start your 14-day trial <ArrowUpRight size={18}/></Link>
          <a className="marketing-button marketing-button-glass" href="#product-showcase">Explore Restrovia <ArrowDownRight size={17}/></a>
        </div>
        <div className="marketing-hero-assurance"><span><Check size={14}/></span> One connected workspace for your whole service</div>
      </div>
      <div className="marketing-hero-visual" aria-label="Preview of Restrovia restaurant software">
        <div className="marketing-hero-orbit" aria-hidden="true" />
        <div className="marketing-preview-window marketing-preview-pos">
          <div className="marketing-preview-chrome"><span className="marketing-window-dots"><i/><i/><i/></span><b>restrovia <small>/ POS terminal</small></b><span className="marketing-preview-status"><i/> LIVE WORKSPACE</span></div>
          <img src={posPreview} alt="Restrovia point of sale with menu, order ticket and billing panel" loading="eager" />
        </div>
        <div className="marketing-preview-ticket">
          <div className="marketing-ticket-top"><span><BellRing size={14}/></span><small>NEW KITCHEN TICKET</small><b>01</b></div>
          <div className="marketing-ticket-dish"><strong>2×</strong><span>Paneer Tikka<small>Table 04 · dine in</small></span></div>
          <div className="marketing-ticket-state"><Clock3 size={13}/> Sent to kitchen <span/></div>
        </div>
        <div className="marketing-preview-invoice"><span><ReceiptIndianRupee size={17}/></span><div><small>Billing, made clear</small><b>GST-ready invoices</b></div><Check size={15}/></div>
      </div>
    </div>
    <div className="marketing-container marketing-hero-foot"><span>ONE WORKSPACE. EVERY SHIFT.</span><div><span>Front of house</span><i/><span>Kitchen</span><i/><span>Back office</span></div></div>
  </section>;
}
