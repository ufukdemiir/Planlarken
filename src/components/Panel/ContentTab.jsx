import { QuickAdd } from './content/QuickAdd';
import { ItemsSection } from './content/ItemsSection';
import { NotesSection } from './content/NotesSection';
import { HabitsSection, CategoriesSection } from './content/HabitsCategories';

export const ContentTab = ({ data, setData, today, notify }) => (
  <>
    <QuickAdd data={data} setData={setData} today={today} notify={notify} />
    <ItemsSection data={data} setData={setData} today={today} />
    <NotesSection data={data} setData={setData} today={today} />
    <HabitsSection data={data} setData={setData} />
    <CategoriesSection data={data} setData={setData} />
  </>
);
