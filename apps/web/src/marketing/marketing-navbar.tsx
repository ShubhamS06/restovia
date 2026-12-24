import { useEffect, useState } from 'react';
import { ArrowDownRight, ArrowRight, ArrowUpRight, BarChart3, ChefHat, ChevronDown, CircleHelp, CreditCard, Menu, Package, QrCode, Store, UtensilsCrossed, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandMark } from '@/components/brand-mark';

type MenuName = 'product' | 'solutions' | 'pricing' | 'resources' | null;

const productLinks = [
  { title: 'Point of sale', copy: 'Fast ordering, billing and GST invoices.', icon: CreditCard, to: '/pos' },
  { title: 'Kitchen display', copy: 'Route KOTs and move tickets in real time.', icon: ChefHat, to: '/kitchen' },
  { title: 'QR ordering', copy: 'Let guests browse and order from the table.', icon: QrCode, to: '#qr-ordering' },
  { title: 'Owner workspace', copy: 'See restaurant operations in one place.', icon: BarChart3, to: '/app' },
];

const solutionLinks = [
  { title: 'Restaurants', copy: 'Coordinate service from order to invoice.', icon: UtensilsCrossed },
  { title: 'Cafés & bakeries', copy: 'Keep counters, menus and kitchen in sync.', icon: Store },
  { title: 'Growing groups', copy: 'Bring multiple branches into one workspace.', icon: Package },
];

export function MarketingNavbar() {
  const [openMenu, setOpenMenu] = useState<MenuName>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpenMenu(null); setMobileOpen(false); } };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const toggle = (name: Exclude<MenuName, null>) => setOpenMenu((current) => current === name ? null : name);
  const close = () => { setOpenMenu(null); setMobileOpen(false); };

  return <header className="marketing-nav-wrap">
    <div className="marketing-navbar">
      <a className="marketing-brand" href="#top" aria-label="Restrovia home" onClick={close}>
        <BrandMark size={36}/><span>restro<span>via</span></span>
      </a>
      <nav className={`marketing-nav-links ${mobileOpen ? 'is-open' : ''}`} aria-label="Main navigation">
        <button className={openMenu === 'product' ? 'is-active' : ''} aria-expanded={openMenu === 'product'} onClick={() => toggle('product')}>Product <ChevronDown size={14}/></button>
        <button className={openMenu === 'solutions' ? 'is-active' : ''} aria-expanded={openMenu === 'solutions'} onClick={() => toggle('solutions')}>Solutions <ChevronDown size={14}/></button>
        <a href="#features" onClick={close}>Features</a>
        <button className={openMenu === 'pricing' ? 'is-active' : ''} aria-expanded={openMenu === 'pricing'} onClick={() => toggle('pricing')}>Pricing <ChevronDown size={14}/></button>
        <button className={openMenu === 'resources' ? 'is-active' : ''} aria-expanded={openMenu === 'resources'} onClick={() => toggle('resources')}>Resources <ChevronDown size={14}/></button>
        <div className="mobile-nav-actions"><Link to="/login" onClick={close}>Log in</Link><Link className="marketing-button marketing-button-primary" to="/register" onClick={close}>Start free trial <ArrowUpRight size={16}/></Link></div>
      </nav>
      <div className="marketing-nav-actions"><Link className="marketing-login" to="/login">Log in</Link><Link className="marketing-button marketing-button-primary" to="/register">Start free trial <ArrowUpRight size={16}/></Link></div>
      <button className="marketing-mobile-toggle" aria-label={mobileOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={mobileOpen} onClick={() => { setMobileOpen((value) => !value); setOpenMenu(null); }}>{mobileOpen ? <X size={21}/> : <Menu size={21}/>}</button>
    </div>
    {openMenu && <div className={`marketing-menu marketing-menu-${openMenu}`} role="region" aria-label={`${openMenu} menu`}>
      {openMenu === 'product' && <>
        <div className="marketing-menu-intro"><span className="marketing-menu-icon"><UtensilsCrossed size={19}/></span><div><b>One connected restaurant</b><p>Give every shift the same clear view of service.</p></div></div>
        <div className="marketing-menu-grid">{productLinks.map(({ title, copy, icon: Icon, to }) => to.startsWith('#') ? <a className="marketing-menu-item" href={to} key={title} onClick={close}><Icon size={19}/><span><b>{title}</b><small>{copy}</small></span><ArrowRight size={15}/></a> : <Link className="marketing-menu-item" to={to} key={title} onClick={close}><Icon size={19}/><span><b>{title}</b><small>{copy}</small></span><ArrowRight size={15}/></Link>)}</div>
      </>}
      {openMenu === 'solutions' && <>
        <div className="marketing-menu-intro"><span className="marketing-menu-icon"><Store size={19}/></span><div><b>Made for how you serve</b><p>Start with one outlet. Add teams and branches as you grow.</p></div></div>
        <div className="marketing-menu-grid">{solutionLinks.map(({ title, copy, icon: Icon }) => <Link className="marketing-menu-item" to="/register" key={title} onClick={close}><Icon size={19}/><span><b>{title}</b><small>{copy}</small></span><ArrowRight size={15}/></Link>)}</div>
      </>}
      {openMenu === 'pricing' && <div className="marketing-pricing-menu"><span className="marketing-menu-icon"><CircleHelp size={19}/></span><div><span className="marketing-overline">PLANS FOR YOUR NEXT STEP</span><b>Compare Restrovia plans</b><p>Start with a 14-day trial, then choose a plan that fits your restaurant.</p><a className="marketing-menu-cta" href="#pricing" onClick={close}>See plans <ArrowDownRight size={16}/></a></div></div>}
      {openMenu === 'resources' && <>
        <div className="marketing-menu-intro"><span className="marketing-menu-icon"><CircleHelp size={19}/></span><div><b>Get to know Restrovia</b><p>Take a look around or return to your workspace.</p></div></div>
        <div className="marketing-resource-links"><a href="#how-it-works" onClick={close}>How it works <ArrowDownRight size={16}/></a><a href="#faq" onClick={close}>Frequently asked questions <ArrowDownRight size={16}/></a><Link to="/login" onClick={close}>Sign in to your workspace <ArrowUpRight size={16}/></Link><Link to="/register" onClick={close}>Create a workspace <ArrowUpRight size={16}/></Link></div>
      </>}
    </div>}
  </header>;
}
