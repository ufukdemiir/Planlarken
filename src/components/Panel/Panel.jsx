import { CalendarRange, ListChecks, Palette, Printer } from 'lucide-react';
import { PlanTab } from './PlanTab';
import { ContentTab } from './ContentTab';
import { DesignTab } from './DesignTab';
import { PrintTab } from './PrintTab';

const TABS = [
  { id: 'plan', label: 'Plan', icon: CalendarRange },
  { id: 'content', label: 'İçerik', icon: ListChecks },
  { id: 'design', label: 'Tasarım', icon: Palette },
  { id: 'print', label: 'Baskı', icon: Printer }
];

export const Panel = ({ tab, setTab, data, setData, today, notify, printProps }) => (
  <aside className="panel no-print" aria-label="Düzenleme paneli">
    <div className="tabs" role="tablist">
      {TABS.map(({ id, label, icon: Icon }) => (
        <button
          key={id} type="button" role="tab" id={`tab-${id}`} aria-selected={tab === id} aria-controls="panel-body"
          className={`tab${tab === id ? ' on' : ''}`} onClick={() => setTab(id)}
        >
          <Icon size={17} />
          {label}
        </button>
      ))}
    </div>
    <div className="panel-body" id="panel-body" role="tabpanel" aria-labelledby={`tab-${tab}`}>
      {tab === 'plan' && <PlanTab data={data} setData={setData} today={today} />}
      {tab === 'content' && <ContentTab data={data} setData={setData} today={today} notify={notify} />}
      {tab === 'design' && <DesignTab data={data} setData={setData} today={today} />}
      {tab === 'print' && <PrintTab data={data} setData={setData} {...printProps} />}
    </div>
  </aside>
);
