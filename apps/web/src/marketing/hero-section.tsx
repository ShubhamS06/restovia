import { ArrowDown, ArrowUpRight, BellRing, Check, Clock3, CookingPot, MoveRight, ReceiptIndianRupee, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import posDashboard from './assets/pos-dashboard.webp';

const diningPhoto = 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1400&q=82';

export function HeroSection() {
  return <section className="marketing-hero" id="top">
    <div className="marketing-hero-grid">
      <div className="marketing-hero-copy">
        <div className="marketing-hero-eyebrow"><span><Sparkles size={14}/></span> GREAT FOOD. SMARTER BUSINESS.</div>
        <h1>Your restaurant.<br/>Your rules.<br/><em>One platform.</em></h1>
        <p className="marketing-hero-subtitle">Serve better. Manage smarter. Grow faster.</p>
        <p className="marketing-hero-description">Manage orders, billing, kitchen operations, inventory, staff and customers from one connected restaurant management platform.</p>
        <div className="marketing-hero-actions" id="hero-actions">
          <Link className="marketing-button marketing-button-accent" to="/register">Start free trial <ArrowUpRight size={18}/></Link>
          <a className="marketing-button marketing-button-quiet" href="#live-demo">Explore live demo <ArrowDown size={17}/></a>
        </div>
        <div className="marketing-hero-assurance"><Check size={15}/><span>14 days to explore the full workspace</span><i aria-hidden="true">·</i><span>No commitment to continue</span></div>
        <a className="marketing-hero-scroll" href="#product-preview">See how it works <span><MoveRight size={16}/></span></a>
      </div>

      <div className="marketing-hero-visual" id="product-preview">
        <div className="marketing-photo-frame"><img src={diningPhoto} alt="A freshly prepared restaurant meal ready to serve" fetchPriority="high"/><div className="marketing-photo-caption"><span>Thoughtful service starts behind the scenes.</span><span className="marketing-photo-mark"><CookingPot size={17}/></span></div></div>
        <div className="marketing-app-preview" aria-label="Restrovia point of sale screen preview">
          <div className="marketing-app-toolbar"><span className="marketing-window-dots"><i/><i/><i/></span><b>restrovia <span>/ POS terminal</span></b><span className="marketing-preview-live"><i/>Product preview</span></div>
          <div className="marketing-app-screen"><img src={posDashboard} alt="Restrovia POS with dish cards and a restaurant order ticket" loading="lazy"/><div className="marketing-screen-redact-top" aria-hidden="true"><span>R</span><b>restrovia</b><i>/ Point of sale</i></div><div className="marketing-screen-redact-profile" aria-hidden="true"/></div>
        </div>
        <div className="marketing-kot-float"><div className="marketing-float-heading"><span><BellRing size={15}/></span><small>NEW KITCHEN TICKET</small><b>01</b></div><div className="marketing-float-order"><strong>2×</strong><span>Paneer Tikka<small>Table 04 · dine in</small></span></div><div className="marketing-float-state"><Clock3 size={13}/> Sent to kitchen <span/></div></div>
        <div className="marketing-gst-float"><span><ReceiptIndianRupee size={17}/></span><div><small>Billing, made clear</small><b>GST-ready invoices</b></div><Check size={15}/></div>
      </div>
    </div>
    <div className="marketing-hero-bottom"><span>ONE WORKSPACE FOR EVERY SHIFT</span><div><span>Front of house</span><i/><span>Kitchen</span><i/><span>Back office</span></div></div>
  </section>;
}
