import { ArrowRight, ArrowUpRight, BarChart3, BellRing, Boxes, BriefcaseBusiness, Check, ChefHat, CircleDollarSign, ClipboardList, CreditCard, FileChartColumn, HandCoins, HeartHandshake, IndianRupee, Layers3, MapPin, PackageCheck, Printer, QrCode, ReceiptIndianRupee, ShieldCheck, ShoppingBag, Smartphone, UsersRound, Utensils, WalletCards, Workflow } from 'lucide-react';
import { Link } from 'react-router-dom';

const features = [
  { id: 'pos', icon: CreditCard, title: 'Restaurant POS & billing', copy: 'Build dine-in and takeaway tickets, apply discounts, split payments and collect cash or digital payments from one fast counter screen.', points: ['GST-aware order totals and invoices', 'Table, takeaway and customer details', 'Thermal print adapter support'] },
  { id: 'kitchen', icon: ChefHat, title: 'Kitchen display & KOT routing', copy: 'Send order items to the right kitchen station and move each ticket from new to preparing to ready as the team cooks.', points: ['Category-based kitchen stations', 'Live order updates for floor and kitchen', 'Preparation notes travel with the item'] },
  { id: 'qr-ordering', icon: QrCode, title: 'Table QR ordering', copy: 'Give each table a scannable menu so guests can browse available dishes and submit orders from their phone.', points: ['Mobile-friendly menu with dish images', 'Orders join the same kitchen workflow', 'Rotatable table links for safer access'] },
  { id: 'inventory', icon: Boxes, title: 'Inventory & recipes', copy: 'Track ingredients, define recipes and record stock movements. Recipe-linked sales can deduct the ingredients used.', points: ['Stock movement ledger', 'Recipe-based ingredient deductions', 'Low-stock visibility for the team'] },
  { id: 'customers', icon: HeartHandshake, title: 'Customers & loyalty', copy: 'Keep customer profiles and visit history together with loyalty points, so returning guests are easier to recognise and serve.', points: ['Customer contact and order history', 'Loyalty points and redemptions', 'Customer details on invoices'] },
  { id: 'team', icon: UsersRound, title: 'Staff, roles & shifts', copy: 'Give team members access to the parts of the workspace their role needs, and record attendance and shifts for daily operations.', points: ['Role-based permissions', 'Staff attendance records', 'Shift and branch assignments'] },
  { id: 'branches', icon: MapPin, title: 'Branches & tenant workspace', copy: 'Manage restaurant settings, menus, staff and branch access under a tenant workspace as your operation grows.', points: ['Branch-scoped access', 'Shared product and menu setup', 'Subscription plan foundations'] },
  { id: 'reports', icon: FileChartColumn, title: 'Reports & expenses', copy: 'Review persisted sales and operational reports, record expenses and understand the day across orders, payments and stock.', points: ['Sales and order summaries', 'Expense tracking', 'Inventory and operating reports'] },
  { id: 'offline', icon: Smartphone, title: 'Offline-ready POS', copy: 'Keep the supported cash-order workflow available during a connection interruption, then sync queued orders when service returns.', points: ['Local IndexedDB order queue', 'Idempotent synchronization', 'Sync status shown in the workspace'] },
  { id: 'integrations', icon: Workflow, title: 'Provider-based integrations', copy: 'Connect supported payment, messaging and printer providers through adapter boundaries, with development and live modes kept distinct.', points: ['Razorpay provider integration', 'WhatsApp Business API provider', 'Network ESC/POS printer adapters'] },
];

const steps = [
  { number: '01', title: 'Take the order', copy: 'Add dishes at the POS, let a waiter use the floor workflow, or let a guest order from a table QR menu.', icon: ClipboardList },
  { number: '02', title: 'Send it to the kitchen', copy: 'Route items to their configured station. Kitchen and service teams can follow ticket progress in real time.', icon: BellRing },
  { number: '03', title: 'Serve and settle', copy: 'Track the ticket through service, collect full or split payments, and create a GST-aware invoice.', icon: ReceiptIndianRupee },
];

const audiences = [
  { title: 'Restaurants', copy: 'Keep table service, takeaway orders, billing and kitchen tickets connected through a busy shift.', icon: Utensils },
  { title: 'Cafés & bakeries', copy: 'Manage a quick counter, a changing menu, customer details and daily sales from one workspace.', icon: ShoppingBag },
  { title: 'Cloud kitchens', copy: 'Bring incoming orders, preparation stations, stock and order reporting into a clear operating flow.', icon: PackageCheck },
  { title: 'Growing restaurant groups', copy: 'Assign team access and branches while keeping core menus and operating practices organised.', icon: Layers3 },
];

const plans = [
  { name: 'Solo Lite', price: '₹499', annual: '₹4,990 / year', description: 'A focused start for one outlet.', limits: '1 branch · 5 staff · 20 tables', features: ['POS and billing', 'Table management', 'Basic reports'] },
  { name: 'Starter', price: '₹899', annual: '₹8,990 / year', description: 'Core tools for a restaurant team.', limits: '1 branch · 15 staff · 60 tables', features: ['Everything in Solo Lite', 'Menu management', 'More team capacity'] },
  { name: 'Growth', price: '₹1,499', annual: '₹14,990 / year', description: 'More room for a growing operation.', limits: 'Up to 3 branches · 50 staff · 200 tables', features: ['Reports and menu tools', 'Inventory and recipes', 'Customer loyalty'] },
  { name: 'Pro / Chain', price: 'Let’s talk', annual: 'Custom workspace needs', description: 'Multi-outlet management foundations.', limits: 'Up to 50 branches · 500 staff · 2,000 tables', features: ['Multi-branch features', 'Expanded operating limits', 'Priority support foundation'] },
];

const faqs = [
  { question: 'What is Restrovia?', answer: 'Restrovia is a restaurant management workspace that brings together point of sale, menus, orders, kitchen display, table QR ordering, inventory, customers, staff and operating reports.' },
  { question: 'Can I try the workspace before choosing a plan?', answer: 'New workspaces start with a 14-day trial on the Solo Lite plan. Create a workspace to explore the operational screens, then review subscription options from your account.' },
  { question: 'Does Restrovia support GST billing?', answer: 'Products can carry GST rates, and the POS calculates order tax and generates invoices from the ticket. Configure your restaurant and branch details before issuing real invoices.' },
  { question: 'Can kitchen orders update in real time?', answer: 'Yes. The waiter, order and kitchen workflows use live updates for tenant and branch channels. Kitchen stations can be configured to route menu categories.' },
  { question: 'What happens if the internet connection drops?', answer: 'The offline POS queue supports cash orders saved locally in the browser and synchronized when connectivity returns. Other workflows and external providers still require their respective services.' },
  { question: 'Can I use my own printer and payment providers?', answer: 'Restrovia includes provider boundaries for network ESC/POS printing and Razorpay. Available behavior depends on the device, provider credentials and configuration.' },
  { question: 'Does WhatsApp messaging work automatically?', answer: 'WhatsApp integration is provider-based and requires valid WhatsApp Business API configuration. Development adapters are available for isolated testing.' },
  { question: 'Can my staff see only their assigned tools?', answer: 'Yes. Role-based permissions and branch assignments scope workspace access for team members.' },
];

export function MarketingContent() {
  return <>
    <section className="mk-section mk-workflow-section" id="how-it-works">
      <div className="mk-container">
        <div className="mk-section-heading mk-center"><span className="marketing-overline">ONE ORDER. A CONNECTED TEAM.</span><h2>From the first tap to the final bill.</h2><p>Give the counter, floor and kitchen a shared view of each order as service moves forward.</p></div>
        <div className="mk-workflow-grid">{steps.map(({ number, title, copy, icon: Icon }) => <article className="mk-workflow-card" key={number}><div className="mk-card-top"><span>{number}</span><Icon size={21}/></div><h3>{title}</h3><p>{copy}</p></article>)}</div>
        <div className="mk-workflow-cta"><Link className="mk-text-link" to="/register">Start your 14-day trial <ArrowRight size={17}/></Link><span>No payment required to create a workspace.</span></div>
      </div>
    </section>

    <section className="mk-section mk-feature-section" id="features">
      <div className="mk-container">
        <div className="mk-section-heading"><span className="marketing-overline">A PRACTICAL RESTAURANT TOOLKIT</span><h2>Everything your service team needs, in one workspace.</h2><p>Restrovia connects front-of-house, kitchen and back-office tasks without hiding everyday work behind a maze of menus.</p></div>
        <div className="mk-feature-grid">{features.map(({ id, icon: Icon, title, copy, points }) => <article className="mk-feature-card" id={id} key={id}><div className="mk-feature-icon"><Icon size={20}/></div><h3>{title}</h3><p>{copy}</p><ul>{points.map((point) => <li key={point}><Check size={14}/>{point}</li>)}</ul></article>)}</div>
      </div>
    </section>

    <section className="mk-section mk-demo-section" id="live-demo">
      <div className="mk-container mk-demo-layout"><div className="mk-demo-copy"><span className="marketing-overline">SEE THE WORKFLOW</span><h2>Clear screens for the people doing the work.</h2><p>Use the live demo workspace to explore a sample restaurant operation. See product cards, build a POS ticket, follow a kitchen order or browse the QR menu flow.</p><div className="mk-demo-links"><Link to="/pos"><CreditCard size={18}/>Open POS terminal<ArrowRight size={16}/></Link><Link to="/kitchen"><ChefHat size={18}/>View kitchen display<ArrowRight size={16}/></Link><Link to="/waiter"><Utensils size={18}/>Explore waiter app<ArrowRight size={16}/></Link></div><small>Sign in with a demo workspace to explore protected screens.</small></div><div className="mk-demo-visual"><div className="mk-demo-window"><div className="mk-demo-window-bar"><span/><span/><span/><b>restrovia / service flow</b></div><div className="mk-demo-order"><span className="mk-demo-chip">DINE IN · TABLE 04</span><div><b>2 × Paneer Tikka</b><small>Less spicy · No onion</small></div><div><b>1 × Butter Naan</b><small>Send to hot kitchen</small></div><div className="mk-demo-total"><span>Ticket total</span><b>₹475.00</b></div></div><div className="mk-demo-route"><span><ClipboardList size={16}/>Order received</span><ArrowRight size={14}/><span><ChefHat size={16}/>Preparing</span><ArrowRight size={14}/><span><Check size={16}/>Ready to serve</span></div></div><div className="mk-demo-note"><BellRing size={17}/><span><b>Kitchen ticket updated</b><small>Live order status for the service team</small></span></div></div></div>
    </section>

    <section className="mk-section mk-audience-section" id="solutions">
      <div className="mk-container"><div className="mk-section-heading mk-center"><span className="marketing-overline">MADE FOR THE WAY YOU SERVE</span><h2>One platform for different kinds of service.</h2><p>Set up a single outlet today, then shape menus, branches and teams around the restaurant you run.</p></div><div className="mk-audience-grid">{audiences.map(({ title, copy, icon: Icon }) => <article className="mk-audience-card" key={title}><Icon size={22}/><h3>{title}</h3><p>{copy}</p></article>)}</div></div>
    </section>

    <section className="mk-section mk-insight-section" id="operations">
      <div className="mk-container mk-insight-layout"><div className="mk-insight-copy"><span className="marketing-overline">A CLEARER VIEW OF THE DAY</span><h2>Know what happened across the shift.</h2><p>Review order activity, payments, expenses and stock movement in operational reports, then use that context to plan the next service.</p><ul><li><BarChart3 size={17}/>Sales and order summaries</li><li><WalletCards size={17}/>Payment and billing records</li><li><IndianRupee size={17}/>Expenses alongside operations</li><li><PackageCheck size={17}/>Inventory movement and recipe use</li></ul><Link className="mk-text-link" to="/register">Set up your restaurant <ArrowRight size={17}/></Link></div><div className="mk-insight-board"><div className="mk-board-heading"><div><small>RESTAURANT WORKSPACE</small><b>Operations at a glance</b></div><span><span/> Sample view</span></div><div className="mk-metric-cards"><div><small>Orders today</small><b>Order activity</b><span>Follow open and completed tickets</span></div><div><small>Payments</small><b>By method</b><span>Review recorded settlements</span></div><div><small>Stock</small><b>Movement log</b><span>See purchases and recipe deductions</span></div></div><div className="mk-activity"><div><span><ShoppingBag size={16}/></span><p><b>Order workflow</b><small>POS → kitchen → invoice</small></p><em>Connected</em></div><div><span><PackageCheck size={16}/></span><p><b>Inventory ledger</b><small>Recipes and stock movements</small></p><em>Tracked</em></div><div><span><ShieldCheck size={16}/></span><p><b>Workspace access</b><small>Role and branch permissions</small></p><em>Scoped</em></div></div><small className="mk-sample-caption">Illustrative product view. Reporting values come from your workspace data.</small></div></div>
    </section>

    <section className="mk-section mk-pricing-section" id="pricing">
      <div className="mk-container"><div className="mk-section-heading mk-center"><span className="marketing-overline">ROOM TO GROW</span><h2>Choose the workspace size that fits.</h2><p>New workspaces start with a 14-day Solo Lite trial. Plan prices and limits below follow Restrovia’s current subscription catalog.</p></div><div className="mk-pricing-grid">{plans.map((plan, index) => <article className={`mk-plan-card ${index === 2 ? 'mk-plan-featured' : ''}`} key={plan.name}>{index === 2 && <span className="mk-plan-badge">FOR GROWING TEAMS</span>}<h3>{plan.name}</h3><p>{plan.description}</p><div className="mk-plan-price">{plan.price}<small>{plan.price.startsWith('₹') ? ' / month' : ''}</small></div><div className="mk-plan-annual">{plan.annual}</div><div className="mk-plan-limits">{plan.limits}</div><ul>{plan.features.map((feature) => <li key={feature}><Check size={14}/>{feature}</li>)}</ul><Link className={index === 2 ? 'marketing-button marketing-button-accent' : 'marketing-button mk-plan-button'} to="/register">{plan.price === 'Let’s talk' ? 'Create a workspace' : 'Start 14-day trial'} <ArrowUpRight size={16}/></Link></article>)}</div><p className="mk-pricing-footnote"><CircleDollarSign size={15}/> Amounts shown in INR. Taxes, provider charges and plan changes are handled according to your subscription and integration setup.</p></div>
    </section>

    <section className="mk-section mk-platform-section" id="platform">
      <div className="mk-container mk-platform-layout"><div><span className="marketing-overline">READY FOR THE RESTAURANT FLOOR</span><h2>Designed for a browser, tablet or counter device.</h2><p>Run the workspace in a modern browser. Use supported local devices for receipt printing and keep the supported cash-order workflow queued during temporary network interruptions.</p><div className="mk-platform-pills"><span><Smartphone size={17}/>Phone & tablet</span><span><BriefcaseBusiness size={17}/>Counter computer</span><span><Printer size={17}/>ESC/POS printer adapter</span></div></div><div className="mk-platform-card"><div className="mk-platform-icon"><Smartphone size={25}/></div><b>One workspace across the shift</b><p>POS, waiter, kitchen and QR ordering use the same restaurant catalog and order lifecycle.</p><div><span>FRONT OF HOUSE</span><i/><span>KITCHEN</span><i/><span>BACK OFFICE</span></div></div></div>
    </section>

    <section className="mk-section mk-trust-section" id="built-for-operations"><div className="mk-container mk-trust-grid"><div><span className="marketing-overline">BUILT AROUND YOUR RESTAURANT</span><h2>Tools that follow the way a restaurant actually runs.</h2></div><article><ShieldCheck size={20}/><b>Your workspace stays tenant-scoped</b><p>Restaurant data, team permissions and branch assignments are separated by workspace.</p></article><article><HandCoins size={20}/><b>Payments remain visible in the bill</b><p>Record full or split tenders and keep the invoice and order record together.</p></article><article><PackageCheck size={20}/><b>Stock is part of the workflow</b><p>Recipes and stock movements connect menu sales to ingredient tracking.</p></article></div></section>

    <section className="mk-section mk-faq-section" id="faq"><div className="mk-container mk-faq-layout"><div className="mk-section-heading"><span className="marketing-overline">QUICK ANSWERS</span><h2>Good to know before your first shift.</h2><p>Details about setup, ordering, billing and the integrations Restrovia supports.</p><Link className="mk-text-link" to="/register">Create a workspace <ArrowRight size={17}/></Link></div><div className="mk-faq-list">{faqs.map(({ question, answer }, index) => <details key={question} open={index === 0}><summary>{question}<span>+</span></summary><p>{answer}</p></details>)}</div></div></section>

    <section className="mk-final-cta"><div className="mk-container mk-final-cta-inner"><div><span className="marketing-overline">YOUR NEXT SERVICE STARTS HERE</span><h2>Bring your restaurant into one clear rhythm.</h2><p>Set up your workspace, add a menu and explore the tools with a 14-day trial.</p></div><Link className="marketing-button marketing-button-accent" to="/register">Start your free trial <ArrowUpRight size={18}/></Link></div></section>
  </>;
}
