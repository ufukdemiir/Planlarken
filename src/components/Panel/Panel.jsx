import { CalendarRange, ListChecks, Palette, Download } from 'lucide-react';
import { PlanTab } from './PlanTab';
import { ContentTab } from './ContentTab';
import { DesignTab } from './DesignTab';
import { ExportTab } from './ExportTab';

const TABS = [
  { id: 'plan', label: 'Plan', icon: CalendarRange },
  { id: 'content', label: 'İçerik', icon: ListChecks },
  { id: 'design', label: 'Tasarım', icon: Palette },
  { id: 'export', label: 'Çıktı', icon: Download }
];

export const Panel = ({ tab, setTab, data, setData, exportProps }) => (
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
      {tab === 'plan' && <PlanTab data={data} setData={setData} />}
      {tab === 'content' && <ContentTab data={data} setData={setData} />}
      {tab === 'design' && <DesignTab data={data} setData={setData} />}
      {tab === 'export' && <ExportTab {...exportProps} />}
    </div>
  </aside>
);
