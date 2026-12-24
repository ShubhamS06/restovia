import { useState } from 'react';
import {
  ArrowRight, ArrowUpRight, BarChart3, BellRing, Boxes, Check, ChefHat,
  CircleHelp, CreditCard, HeartHandshake, Layers3, PackageCheck,
  Printer, QrCode, ReceiptIndianRupee, ShieldCheck, ShoppingBag, Smartphone,
  Sparkles, UtensilsCrossed, UsersRound, WalletCards, Workflow,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import cafeImage from './assets/solution-cafe.webp';
import bakeryImage from './assets/solution-bakery.webp';
import cloudKitchenImage from './assets/solution-cloud-kitchen.webp';
import quickServiceImage from './assets/solution-quick-service.webp';
import restaurantGroupsImage from './assets/solution-restaurant-groups.webp';
import posImage from './assets/product-pos.webp';
import kitchenImage from './assets/product-kitchen.webp';
import waiterImage from './assets/product-waiter.webp';
import qrImage from './assets/product-qr.webp';

const restaurantImage = '/marketing/hero-restaurant.webp';

const solutions = [
  { title: 'Restaurants', detail: 'Keep the dining room, kitchen and bill moving together.', image: restaurantImage, alt: 'A warmly lit restaurant interior with forest-green seating', kind: 'Full-service dining' },
  { title: 'Cafés', detail: 'A calmer counter flow for quick orders and regulars.', image: cafeImage, alt: 'Guests sharing coffee in a warm Indian cafe', kind: 'Counter & table service' },
  { title: 'Bakeries', detail: 'Bring the counter, menu and daily operations into view.', image: bakeryImage, alt: 'Baker bringing fresh bread and croissants from the oven', kind: 'Fresh from the oven' },
  { title: 'Cloud kitchens', detail: 'Coordinate prep, tickets, stock and order progress.', image: cloudKitchenImage, alt: 'Indian kitchen team preparing dishes during service', kind: 'Delivery-led operations' },
  { title: 'Quick service', detail: 'Keep counter ordering and kitchen handoff clear.', image: quickServiceImage, alt: 'Staff member handing a meal to a customer at a counter', kind: 'Fast, friendly service' },
  { title: 'Restaurant groups', detail: 'Organise branches, teams and shared menus as you grow.', image: restaurantGroupsImage, alt: 'Restaurant operators planning work on a tablet', kind: 'Multi-outlet teams' },
];

const products = [
  { id: 'pos', title: 'POS & billing', eyebrow: 'AT THE COUNTER', copy: 'Build dine-in and takeaway tickets, apply discounts, split tenders and create GST-aware invoices from the same service flow.', image: posImage, alt: 'Restrovia POS terminal showing products, a ticket and payment details', icon: CreditCard },
  { id: 'kitchen', title: 'Kitchen display', eyebrow: 'BEHIND THE PASS', copy: 'Route items to configured stations and move each kitchen ticket from new to preparing to ready.', image: kitchenImage, alt: 'Restrovia kitchen display showing live kitchen order tickets', icon: ChefHat },
  { id: 'waiter', title: 'Waiter app', eyebrow: 'ON THE FLOOR', copy: 'Help the floor team select tables, add items, capture instructions and send kitchen orders.', image: waiterImage, alt: 'Restrovia waiter app with table and order controls', icon: UtensilsCrossed },
  { id: 'qr-ordering', title: 'Table QR ordering', eyebrow: 'IN YOUR GUEST’S HAND', copy: 'Give guests a mobile menu to browse available dishes and send an order into your restaurant workflow.', image: qrImage, alt: 'Restrovia customer QR menu on a mobile phone', icon: QrCode },
  { id: 'dashboard', title: 'Owner workspace', eyebrow: 'ACROSS THE SHIFT', copy: 'Review persisted sales, orders, payments, expenses and stock movement in your workspace reports.', icon: BarChart3 },
];

const bentoFeatures = [
  { icon: ReceiptIndianRupee, title: 'Billing that follows the ticket', copy: 'GST-aware totals, saved invoice lines and split payments.', className: 'bento-billing' },
  { icon: BellRing, title: 'Kitchen, in the loop', copy: 'Route KOTs and follow preparation through live updates.', className: 'bento-kitchen' },
  { icon: QrCode, title: 'A menu guests can open', copy: 'QR ordering connects the table to your live catalog.', className: 'bento-qr' },
  { icon: Boxes, title: 'Ingredients with context', copy: 'Recipes, stock movements and low-stock visibility.', className: 'bento-stock' },
  { icon: HeartHandshake, title: 'Remember your regulars', copy: 'Keep customer profiles, visits and loyalty together.', className: 'bento-loyalty' },
  { icon: UsersRound, title: 'Teams that know their role', copy: 'Role permissions, branch assignments and shifts.', className: 'bento-team' },
  { icon: Layers3, title: 'Room for more outlets', copy: 'Organise branches under one tenant workspace.', className: 'bento-branches' },
  { icon: WalletCards, title: 'A clearer close of day', copy: 'Bring orders, payments, expenses and stock into view.', className: 'bento-reports' },
];

const steps = [
  { title: 'Customer orders', copy: 'At the POS, through the waiter app or by table QR.', icon: ShoppingBag },
  { title: 'Kitchen prepares', copy: 'Tickets arrive at the station configured for each category.', icon: ChefHat },
  { title: 'Staff serves', copy: 'The floor team follows the table and order status.', icon: UtensilsCrossed },
  { title: 'Cashier settles', copy: 'Record payment and create the GST-aware invoice.', icon: ReceiptIndianRupee },
  { title: 'Owner reviews', copy: 'Use operational reports to understand the shift.', icon: BarChart3 },
];

const plans = [
  { name: 'Solo Lite', month: 499, year: 4990, description: 'A focused start for one outlet.', limits: '1 branch · 5 staff · 20 tables', features: ['POS and billing', 'Table management', 'Basic reports'] },
  { name: 'Starter', month: 899, year: 8990, description: 'Core restaurant operations.', limits: '1 branch · 15 staff · 60 tables', features: ['Everything in Solo Lite', 'Menu management', 'More team capacity'] },
  { name: 'Growth', month: 1499, year: 14990, description: 'More room for a growing team.', limits: 'Up to 3 branches · 50 staff · 200 tables', features: ['Reports and menu tools', 'Inventory and recipes', 'Customer loyalty'] },
  { name: 'Pro / Chain', month: 0, year: 0, description: 'Multi-outlet management foundations.', limits: 'Up to 50 branches · 500 staff · 2,000 tables', features: ['Multi-branch features', 'Expanded operating limits', 'Priority support foundation'] },
];

const faqs = [
  { question: 'What is Restrovia?', answer: 'Restrovia is a restaurant management workspace that brings together point of sale, menus, orders, kitchen display, table QR ordering, inventory, customers, staff and operating reports.' },
  { question: 'Can I try the workspace before choosing a plan?', answer: 'New workspaces start with a 14-day trial on Solo Lite. Create a workspace to explore the operational screens, then review subscription options from your account.' },
  { question: 'Does Restrovia support GST billing?', answer: 'Products can carry GST rates, and the POS calculates order tax and generates invoices from the ticket. Configure your restaurant and branch details before issuing real invoices.' },
  { question: 'Can kitchen orders update in real time?', answer: 'Waiter, order and kitchen workflows use live updates for tenant and branch channels. Kitchen stations can be configured to route menu categories.' },
  { question: 'What happens if the internet connection drops?', answer: 'The supported offline POS queue saves cash orders locally in the browser and syncs them when connectivity returns. Other workflows and external providers still require their respective services.' },
  { question: 'Can I use my own printer and payment providers?', answer: 'Restrovia includes provider boundaries for network ESC/POS printing and Razorpay. Available behavior depends on the device, provider credentials and configuration.' },
  { question: 'Does WhatsApp messaging work automatically?', answer: 'WhatsApp integration requires valid WhatsApp Business API configuration. Development adapters are available for isolated testing.' },
];

const money = (amount: number) => new Intl.NumberFormat('en-IN').format(amount);

function MarketingReportPreview() {
  return <div className="marketing-report-preview" aria-label="Illustrative reporting workspace preview">
    <div className="marketing-report-toolbar"><span className="marketing-report-brand"><i/>restrovia <small>/ Reports & expenses</small></span><span className="marketing-board-live"><i/> YOUR WORKSPACE</span></div>
    <div className="marketing-report-body"><span className="marketing-report-label">OPERATIONS OVERVIEW</span><h4>Today in your restaurant</h4><p>Sales and operating records from across the shift.</p>
      <div className="marketing-report-cards"><div><span>ORDERS</span><b>Order summaries</b><i className="report-spark report-spark-one"/></div><div><span>PAYMENTS</span><b>Settlement records</b><i className="report-spark report-spark-two"/></div><div><span>INVENTORY</span><b>Stock movements</b><i className="report-spark report-spark-three"/></div></div>
      <div className="marketing-report-ledger"><span>WORKSPACE ACTIVITY</span><b><ShoppingBag size={13}/> Orders & invoices</b><b><PackageCheck size={13}/> Recipes & stock</b><b><UsersRound size={13}/> Team & branches</b></div>
      <small className="marketing-report-caption">Illustrative preview. Live figures are shown from your workspace data.</small>
    </div>
  </div>;
}

export function MarketingContent() {
  const [activeProduct, setActiveProduct] = useState(0);
  const [annualBilling, setAnnualBilling] = useState(false);
  const active = products[activeProduct];
  const ActiveIcon = active.icon;

  return <>
    <section className="marketing-section marketing-solutions" id="solutions">
      <div className="marketing-container">
        <div className="marketing-section-heading marketing-heading-row"><div><span className="marketing-overline">GOOD SERVICE HAS MANY SHAPES</span><h2>Built around the way <em>you serve.</em></h2></div><p>From the first coffee to a full dining room, keep the people and work behind each order connected.</p></div>
        <div className="marketing-solution-grid">{solutions.map((item, index) => <article className={`marketing-solution-card ${index === 0 ? 'solution-featured' : ''}`} key={item.title}>
          <img src={item.image} alt={item.alt} loading="lazy" />
          <div className="marketing-solution-shade" />
          <div className="marketing-solution-label">{item.kind}</div>
          <div className="marketing-solution-copy"><h3>{item.title}</h3><p>{item.detail}</p><a href="#product-showcase" aria-label={`See Restrovia for ${item.title}`}>Explore the workflow <ArrowUpRight size={15}/></a></div>
        </article>)}</div>
      </div>
    </section>

    <section className="marketing-section marketing-product-section" id="product-showcase">
      <div className="marketing-container">
        <div className="marketing-section-heading marketing-heading-row"><div><span className="marketing-overline">REAL SCREENS. ONE SHARED WORKFLOW.</span><h2>Every role gets a <em>clear view.</em></h2></div><p>Explore the existing Restrovia screens in the context where your team uses them.</p></div>
        <div className="marketing-product-layout">
          <div className="marketing-product-list" role="tablist" aria-label="Restrovia product screens" aria-orientation="vertical">
            {products.map(({ id, title, eyebrow, icon: Icon }, index) => <button className={`marketing-product-tab ${activeProduct === index ? 'is-selected' : ''}`} type="button" role="tab" aria-selected={activeProduct === index} aria-controls="marketing-product-panel" id={`product-tab-${id}`} key={id} onClick={() => setActiveProduct(index)}>
              <span className="marketing-product-tab-icon"><Icon size={19}/></span><span><small>{eyebrow}</small><b>{title}</b></span><ArrowRight size={16}/>
            </button>)}
          </div>
          <div className="marketing-product-detail" role="tabpanel" id="marketing-product-panel" aria-labelledby={`product-tab-${active.id}`}>
            <div className="marketing-product-detail-copy"><span className="marketing-product-kicker"><ActiveIcon size={15}/>{active.eyebrow}</span><h3>{active.title}</h3><p>{active.copy}</p><Link className="marketing-text-link" to={active.id === 'dashboard' ? '/app' : active.id === 'qr-ordering' ? '/register' : `/${active.id}`}>{active.id === 'qr-ordering' ? 'Set up QR ordering' : 'Explore the workspace'} <ArrowUpRight size={16}/></Link></div>
            {active.id === 'dashboard' ? <MarketingReportPreview/> : <div className="marketing-device-frame"><div className="marketing-device-top"><span/><span/><span/><b>restrovia <small>/ {active.title}</small></b></div><img key={active.image} src={active.image} alt={active.alt} loading="lazy" /></div>}
          </div>
        </div>
      </div>
    </section>

    <section className="marketing-section marketing-bento-section" id="features">
      <div className="marketing-container">
        <div className="marketing-section-heading"><span className="marketing-overline">THE WORK BEHIND A GREAT SERVICE</span><h2>Less handoff. More <em>harmony.</em></h2><p>Useful tools meet the everyday details of running a restaurant.</p></div>
        <div className="marketing-bento-grid">
          <article className="marketing-bento-card bento-visual-card"><img src={cloudKitchenImage} alt="Chef carefully plating a dish in a restaurant kitchen" loading="lazy"/><div className="marketing-bento-visual-copy"><span>FROM ORDER TO PASS</span><h3>The next step is easy to see.</h3></div></article>
          {bentoFeatures.map(({ icon: Icon, title, copy, className }) => <article className={`marketing-bento-card marketing-bento-feature ${className}`} key={title}><span className="marketing-bento-icon"><Icon size={19}/></span><div><h3>{title}</h3><p>{copy}</p></div><ArrowUpRight size={15} className="marketing-bento-arrow"/></article>)}
          <article className="marketing-bento-card bento-image-card"><img src={bakeryImage} alt="Fresh bread and pastries ready for the bakery counter" loading="lazy"/><div><span>THE DAILY DETAILS</span><h3>Make room for what matters.</h3></div></article>
        </div>
      </div>
    </section>

    <section className="marketing-workflow-section" id="how-it-works">
      <div className="marketing-container">
        <div className="marketing-workflow-intro"><span className="marketing-overline">ONE SERVICE, CONNECTED</span><h2>From the first tap to <em>the final review.</em></h2><p>Each person can see the part of the order that helps them move the service forward.</p></div>
        <div className="marketing-workflow-track">{steps.map(({ title, copy, icon: Icon }, index) => <article className="marketing-workflow-step" key={title}><div className="marketing-workflow-node"><Icon size={19}/><span>{String(index + 1).padStart(2, '0')}</span></div><h3>{title}</h3><p>{copy}</p></article>)}</div>
      </div>
    </section>

    <section className="marketing-section marketing-owner-section" id="operations">
      <div className="marketing-container marketing-owner-layout">
        <div className="marketing-owner-photo"><img src={restaurantGroupsImage} alt="Restaurant owner and operator reviewing their outlet together" loading="lazy"/><div className="marketing-owner-note"><span><Sparkles size={15}/></span><div><small>YOUR RESTAURANT, IN VIEW</small><b>Across every shift.</b></div></div></div>
        <div className="marketing-owner-copy"><span className="marketing-overline">FOR THE PEOPLE BEHIND THE NUMBERS</span><h2>Know what happened. Plan <em>what comes next.</em></h2><p>Follow order activity, payments, expenses and stock movement, then bring that context into your next service.</p>
          <ul><li><BarChart3 size={17}/>Sales and order summaries</li><li><WalletCards size={17}/>Payment and billing records</li><li><PackageCheck size={17}/>Inventory movement and recipe use</li><li><ShieldCheck size={17}/>Workspace, role and branch access</li></ul>
          <Link className="marketing-text-link" to="/register">Set up your restaurant <ArrowUpRight size={16}/></Link>
          <MarketingReportPreview/>
        </div>
      </div>
    </section>

    <section className="marketing-section marketing-trust-section" id="integrations">
      <div className="marketing-container marketing-trust-layout"><div><span className="marketing-overline">TOOLS THAT FIT THE SHIFT</span><h2>Ready for your people, <em>place and devices.</em></h2><p>Restrovia runs in a modern browser and includes provider boundaries for supported payment, messaging and printing workflows.</p><Link className="marketing-text-link" to="/register">Create your workspace <ArrowRight size={16}/></Link></div>
        <div className="marketing-capability-list"><article><span><Smartphone size={19}/></span><div><b>Phone, tablet or counter computer</b><small>Responsive browser workspace for floor, kitchen and office.</small></div></article><article><span><CreditCard size={19}/></span><div><b>Razorpay provider</b><small>Payment behavior follows your provider mode and credentials.</small></div></article><article><span><Printer size={19}/></span><div><b>Network ESC/POS adapters</b><small>Printer support depends on device and configuration.</small></div></article><article><span><Workflow size={19}/></span><div><b>WhatsApp Business API provider</b><small>Requires a configured WhatsApp Business API account.</small></div></article></div>
      </div>
    </section>

    <section className="marketing-section marketing-pricing-section" id="pricing">
      <div className="marketing-container">
        <div className="marketing-section-heading marketing-heading-centered"><span className="marketing-overline">START WITH TODAY’S SERVICE</span><h2>A plan for the <em>next step.</em></h2><p>New workspaces start with a 14-day Solo Lite trial. Prices and operating limits follow Restrovia’s subscription catalog.</p>
          <div className="marketing-billing-switch" role="group" aria-label="Billing interval"><button type="button" className={!annualBilling ? 'is-active' : ''} aria-pressed={!annualBilling} onClick={() => setAnnualBilling(false)}>Monthly</button><button type="button" className={annualBilling ? 'is-active' : ''} aria-pressed={annualBilling} onClick={() => setAnnualBilling(true)}>Yearly <span>2 months free</span></button></div>
        </div>
        <div className="marketing-pricing-grid">{plans.map((plan, index) => <article className={`marketing-plan-card ${index === 2 ? 'plan-emphasis' : ''}`} key={plan.name}>{index === 2 && <span className="marketing-plan-badge">FOR GROWING TEAMS</span>}<span className="marketing-plan-index">0{index + 1} / RESTROVIA</span><h3>{plan.name}</h3><p>{plan.description}</p><div className="marketing-plan-price">{plan.month ? <><strong>₹{money(annualBilling ? plan.year : plan.month)}</strong><span>/{annualBilling ? 'year' : 'month'}</span></> : <strong>Let’s talk</strong>}</div><div className="marketing-plan-limits">{plan.limits}</div><ul>{plan.features.map((feature) => <li key={feature}><Check size={14}/>{feature}</li>)}</ul><Link className={index === 2 ? 'marketing-button marketing-button-accent' : 'marketing-button marketing-button-outline'} to="/register">{plan.month ? 'Start 14-day trial' : 'Create a workspace'} <ArrowUpRight size={16}/></Link></article>)}</div>
        <p className="marketing-pricing-footnote"><CircleHelp size={15}/> Amounts shown in INR. Plan changes, taxes and provider charges are handled according to subscription and integration setup.</p>
      </div>
    </section>

    <section className="marketing-section marketing-faq-section" id="faq">
      <div className="marketing-container marketing-faq-layout"><div><span className="marketing-overline">GOOD TO KNOW</span><h2>Before the <em>next shift.</em></h2><p>Answers about setup, billing and supported workflows.</p><Link className="marketing-text-link" to="/register">Try Restrovia for 14 days <ArrowRight size={16}/></Link></div><div className="marketing-faq-list">{faqs.map(({ question, answer }, index) => <details key={question} open={index === 0}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}</div></div>
    </section>

    <section className="marketing-final-cta"><div className="marketing-final-image" aria-hidden="true"/><div className="marketing-container marketing-final-content"><span className="marketing-overline">YOUR NEXT SERVICE STARTS HERE</span><h2>Your next great service <em>starts here.</em></h2><p>Bring orders, people and everyday operations into one clear rhythm.</p><Link className="marketing-button marketing-button-accent" to="/register">Start your 14-day free trial <ArrowUpRight size={18}/></Link></div></section>
  </>;
}
