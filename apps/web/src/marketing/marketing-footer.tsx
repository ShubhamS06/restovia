import { ArrowUpRight, Mail, UtensilsCrossed } from 'lucide-react';
import { Link } from 'react-router-dom';

export function MarketingFooter() {
  return <footer className="mk-footer">
    <div className="mk-container">
      <div className="mk-footer-main">
        <div className="mk-footer-brand-column"><a className="marketing-brand" href="#top"><span className="marketing-brand-mark"><UtensilsCrossed size={19}/></span><span>restrovia</span></a><p>One connected workspace for restaurant service, kitchen operations and the work behind the counter.</p><Link className="mk-footer-trial" to="/register">Start a 14-day trial <ArrowUpRight size={16}/></Link></div>
        <div className="mk-footer-links"><b>Product</b><a href="#features">All features</a><a href="#how-it-works">How it works</a><a href="#pricing">Plans</a><a href="#platform">Devices & printing</a></div>
        <div className="mk-footer-links"><b>For your team</b><a href="#solutions">Restaurants & cafés</a><a href="#solutions">Cloud kitchens</a><a href="#operations">Reports & operations</a><a href="#qr-ordering">QR ordering</a></div>
        <div className="mk-footer-links"><b>Your workspace</b><Link to="/login">Log in</Link><Link to="/register">Create a workspace</Link><a href="#faq">Frequently asked questions</a><a href="#integrations">Provider integrations</a></div>
      </div>
      <div className="mk-footer-bottom"><span>© {new Date().getFullYear()} Restrovia. Restaurant operations, brought together.</span><span><Mail size={14}/> Need help? Create a workspace to access support options.</span><a href="#top">Back to top ↑</a></div>
    </div>
  </footer>;
}
