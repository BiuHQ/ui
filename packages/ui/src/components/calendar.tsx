'use client';
import React, {useEffect,useId,useImperativeHandle,useMemo,useRef,useState} from 'react';
export type DateRange = {start:Date|null;end:Date|null};
export type CalendarValue = Date | DateRange | Date[] | null;
export type CalendarLabels = {today:string;goToToday:string;previousMonth:string;nextMonth:string;chooseMonth:string;chooseYear:string;backToDays:string;todaySuffix:string;hasEventsSuffix:string};
export type CalendarProps = Omit<React.ComponentProps<'div'>,'onChange'|'defaultValue'> & {mode?:'single'|'range'|'multiple';value?:CalendarValue;defaultValue?:CalendarValue;onChange?:(value:CalendarValue)=>void;month?:Date;defaultMonth?:Date;onMonthChange?:(month:Date)=>void;weekStartsOn?:0|1;locale?:string;labels?:Partial<CalendarLabels>;minDate?:Date;maxDate?:Date;
 /** In range mode, disabled dates cannot be endpoints and can occur between them. */
 isDateDisabled?:(date:Date)=>boolean;
 markedDates?:Record<string,string|string[]>;variant?:'tiles'|'minimal';showTodayButton?:boolean;showOutsideDays?:boolean;fixedWeeks?:boolean};
export function createCalendarDate(year: number, month: number, day: number, hours = 0, minutes = 0, seconds = 0, milliseconds = 0) {
  if (year < 0 || year >= 100) return new Date(year, month, day, hours, minutes, seconds, milliseconds);
  // The numeric Date constructor treats years 0–99 as 1900–1999.
  const date = new Date(0);
  date.setHours(0, 0, 0, 0);
  date.setFullYear(year, month, day);
  date.setHours(hours, minutes, seconds, milliseconds);
  return date;
}

export function createCalendarCivilDate(year: number, month: number, day: number) {
  const civil = new Date(0);
  civil.setUTCFullYear(year, month, day);
  return civil;
}

export function createCalendarDaySlot(civil: Date): Date | null {
  const year = civil.getUTCFullYear();
  const month = civil.getUTCMonth();
  const day = civil.getUTCDate();
  const date = createCalendarDate(year, month, day);
  // Some time zones have skipped a whole date. Keep the calendar slot without selecting a different date.
  return date.getFullYear() === year && date.getMonth() === month && date.getDate() === day ? date : null;
}

export function toDateKey(d: Date) {
  const year = d.getFullYear();
  const yearKey = year >= 0 ? String(year).padStart(4, '0') : String(year);
  return `${yearKey}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const day=(d:Date)=>createCalendarDate(d.getFullYear(),d.getMonth(),d.getDate());
const css=`
@layer components.biu-tokens, components.biu-base, components.biu-appearance, components.biu-theme;
@layer components.biu-base {
[data-biu="calendar"]{--cal-text:#17171b;--cal-muted:#74747e;--cal-tile:#f4f4f5;--cal-selected:#18181b;--cal-on:#fff;--cal-band:#e4e4e8;width:min(100%,312px);color:var(--cal-text);font:400 13px/1.3 var(--biu-font-sans, Inter,InterVariable,ui-sans-serif,system-ui,sans-serif);font-variant-numeric:tabular-nums}
[data-biu="calendar"][data-pending]{min-block-size:252px}[data-biu="calendar"][data-pending="fixed"]{min-block-size:290px}
[data-biu="calendar"] *,[data-biu="calendar"] *::before,[data-biu="calendar"] *::after{box-sizing:border-box}[data-biu="calendar-head"]{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:var(--biu-space-8, 8px);margin-bottom:8px}[data-biu="calendar-actions"]{display:flex;gap:4px}
[data-biu="calendar"] button{font:inherit;color:inherit;cursor:pointer;border:0}[data-biu="calendar"] [data-biu="calendar-nav"]{display:inline-flex;align-items:center;justify-content:center;background:var(--cal-tile);border-radius:var(--biu-radius-pill, 999px);min-width:28px;height:28px;padding:0 9px;font-size:12px;font-weight:500;transition:background-color var(--biu-duration-instant, 120ms) ease,transform var(--biu-duration-instant, 120ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1))}[data-biu="calendar"] [data-biu="calendar-nav"]:active:not(:disabled){transform:scale(.94)}[data-biu="calendar"] [data-biu="calendar-nav"]:is([data-nav="prev"],[data-nav="next"]){width:28px;padding:0}[data-biu="calendar"] [data-biu="calendar-title"]{display:inline-flex;align-items:center;gap:var(--biu-space-4, 4px);background:transparent;padding:4px 0;font-family:var(--biu-font-heading, var(--biu-font-sans, Inter,InterVariable,ui-sans-serif,system-ui,sans-serif));font-size:14.5px;font-weight:720;white-space:nowrap}[data-biu="calendar-grid"]{animation:biu-calendar-month var(--biu-duration-standard, 220ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1)) both;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:0;text-align:center}[data-biu="calendar-week"]{display:grid;grid-column:1/-1;grid-template-columns:repeat(7,minmax(0,1fr))}[data-biu="calendar-week"] [data-biu="calendar-day"]{width:100%}[data-biu="calendar-weekday"]{color:var(--cal-muted);font-size:11.5px;line-height:16px;padding:5px 0}
[data-biu="calendar-day"]{position:relative;display:grid;place-items:center;min-width:0;height:38px;background:transparent;transition:transform var(--biu-duration-instant, 120ms) var(--biu-ease-out, cubic-bezier(.22,1,.36,1))}
[data-biu="calendar-day"]::before,[data-biu="calendar-day"]::after{content:"";position:absolute;left:50%;top:50%;width:min(32px,calc(100% - 4px));height:auto;aspect-ratio:1;translate:-50% -50%;border-radius:9px;pointer-events:none}
[data-biu="calendar-day"]::before{background:var(--cal-tile)}[data-biu="calendar"][data-variant="minimal"] [data-biu="calendar-day"]::before{background:transparent}
[data-biu="calendar-day"]::after{background:var(--cal-selected);transform:scale(.45);opacity:0;transition:transform 240ms var(--biu-ease-pop, cubic-bezier(.2,1.35,.4,1)),opacity var(--biu-duration-quick, 160ms) ease}
[data-biu="calendar-day"][data-in-range]::before{width:100%;height:32px;aspect-ratio:auto;border-radius:0;background:var(--cal-band)}[data-biu="calendar-day"][data-range-start]::before,[data-biu="calendar-day"][data-range-end]::before{width:50%;height:32px;aspect-ratio:auto;border-radius:0;background:var(--cal-band);translate:0 -50%}[data-biu="calendar-day"][data-range-end]::before{left:0}[data-biu="calendar"] [data-biu="calendar-day"][data-in-range][data-cap-start]::before{border-top-left-radius:9px;border-bottom-left-radius:9px}[data-biu="calendar"] [data-biu="calendar-day"][data-in-range][data-cap-end]::before{border-top-right-radius:9px;border-bottom-right-radius:9px}
[data-biu="calendar-day"]:is([data-selected],[aria-pressed="true"]){z-index:1;color:var(--cal-on)}[data-biu="calendar-day"]:is([data-selected],[aria-pressed="true"])::after{transform:scale(1);opacity:1}
[data-biu="calendar-day"][data-today]:not([data-selected],[aria-pressed="true"])::before{outline:1px solid var(--cal-selected);outline-offset:-2px}
[data-biu="calendar-day-label"]{position:relative;z-index:1}[data-biu="calendar-grid"][data-picker] {padding:16px 0;align-content:center}[data-picker] [data-biu="calendar-day"]{height:44px;font-size:13px}[data-picker] [data-biu="calendar-day"]::before,[data-picker] [data-biu="calendar-day"]::after{width:min(68px,calc(100% - 8px));height:34px;aspect-ratio:auto}[data-biu="calendar-title"] svg{flex:none;width:14px;height:14px;transition:transform var(--biu-duration-slow, 260ms) cubic-bezier(.4,0,.2,1)}[data-biu="calendar-title"][data-open] svg{transform:rotate(180deg)}
[data-biu="calendar-day"][data-outside]{opacity:.5}[data-biu="calendar"] button:focus-visible{outline:2px solid var(--biu-color-focus, rgba(0,96,226,.7));outline-offset:2px}[data-biu="calendar"] button:disabled{opacity:.35;cursor:not-allowed}[data-biu="calendar-day"]:active:not(:disabled){transform:scale(.93)}[data-biu="calendar-dots"]{z-index:2;position:absolute;bottom:4px;left:0;right:0;display:flex;justify-content:center;gap:2px}[data-biu="calendar-dots"] i{width:4px;height:4px;border-radius:50%}
html[data-appearance="dark"] [data-biu="calendar"]{--cal-text:#f1f1f1;--cal-muted:#aaa;--cal-tile:#303034;--cal-selected:#f3f3f3;--cal-on:#171717;--cal-band:#4b4b4f}html[data-biu-theme="comic"] [data-biu="calendar"]{--cal-text:#171717;--cal-muted:#555;--cal-tile:#fffdf3;--cal-selected:#ffe05a;--cal-on:#171717;--cal-band:#f7d7ec}html[data-biu-theme="comic"] [data-biu="calendar-day"]::before,html[data-biu-theme="comic"] [data-biu="calendar-day"]::after{border:2px solid #171717;border-radius:5px}html[data-biu-theme="comic"] [data-biu="calendar-day"]:is([data-in-range],[data-range-start],[data-range-end])::before{border:0;border-radius:0}html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="calendar"]{--cal-text:#f5edc8;--cal-muted:#c8c0a4;--cal-tile:#303030;--cal-band:#655368}html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="calendar-day"]::before,html[data-appearance="dark"][data-biu-theme="comic"] [data-biu="calendar-day"]::after{border-color:#f5edc8}@keyframes biu-calendar-month{from{opacity:0;transform:translateX(calc(8px * var(--cal-direction,1)))}to{opacity:1;transform:translateX(0)}}@media(prefers-reduced-motion:reduce){[data-biu="calendar-grid"]{animation:none}[data-biu="calendar-day"],[data-biu="calendar-day"]::after{transition:none}[data-biu="calendar-day"]:active{transform:none}}
}
`;
export function Calendar({mode='single',value,defaultValue=null,onChange,month,defaultMonth,onMonthChange,weekStartsOn=0,locale,labels,minDate,maxDate,isDateDisabled,markedDates={},variant='tiles',showTodayButton=true,showOutsideDays=false,fixedWeeks=false,ref,...props}:CalendarProps){
 const t:CalendarLabels={today:'Today',goToToday:'Go to today',previousMonth:'Previous month',nextMonth:'Next month',chooseMonth:'choose month',chooseYear:'choose year',backToDays:'back to days',todaySuffix:', today',hasEventsSuffix:', has events',...labels};
 const titleId=useId();
 const root=useRef<HTMLDivElement>(null);useImperativeHandle(ref,()=>root.current!,[]);const [picker,setPicker]=useState<'day'|'month'|'year'>('day');const [direction,setDirection]=useState(1);
 const [internal,setInternal]=useState<CalendarValue>(defaultValue);const selected=value===undefined?internal:value;
 const selectedInitial=selected instanceof Date?selected:Array.isArray(selected)?selected[0]:selected?.start??selected?.end;
 const initial=defaultMonth??selectedInitial;
 const [internalMonth,setInternalMonth]=useState<Date|null>(()=>initial?createCalendarDate(initial.getFullYear(),initial.getMonth(),1):null);
 const visible=month??internalMonth;
 const first=createCalendarDate(visible?.getFullYear()??2000,visible?.getMonth()??0,1);
 const [pickerYear,setPickerYear]=useState(first.getFullYear());
 const [todayDate,setTodayDate]=useState<Date|null>(null);
 useEffect(()=>{
  const now=new Date();
  setTodayDate(now);
  // The default month follows the browser's local date, which can differ from the server's.
  setInternalMonth(current=>{
   if(current)return current;
   const initial=minDate&&day(now)<day(minDate)?minDate:maxDate&&day(now)>day(maxDate)?maxDate:now;
   return createCalendarDate(initial.getFullYear(),initial.getMonth(),1);
  });
 },[]);
 const pendingFocus=useRef<{dateKey:string;monthKey:string;origin:Element|null;exactOnly?:boolean}|null>(null);
 const arrowSearch=useRef<(() => void)|null>(null);
 function changeMonth(date:Date){const next=createCalendarDate(date.getFullYear(),date.getMonth(),1);if(pendingFocus.current?.monthKey!==toDateKey(next))pendingFocus.current=null;setDirection(next<first?-1:1);if(month===undefined)setInternalMonth(next);setPickerYear(next.getFullYear());onMonthChange?.(next)}
 const key=(d:Date)=>toDateKey(d);const outOfRange=(d:Date)=>Boolean((minDate&&day(d)<day(minDate))||(maxDate&&day(d)>day(maxDate)));const disabled=(d:Date)=>Boolean(outOfRange(d)||isDateDisabled?.(d));
 function choose(date:Date){arrowSearch.current=null;if(disabled(date))return;let next:CalendarValue;if(mode==='single')next=date;else if(mode==='multiple'){const list=Array.isArray(selected)?selected:[];next=list.some(d=>key(d)===key(date))?list.filter(d=>key(d)!==key(date)):[...list,date]}else{const range=selected&&!(selected instanceof Date)&&!Array.isArray(selected)?selected:null;next=!range?.start||range.end?{start:date,end:null}:day(date)<day(range.start)?{start:date,end:null}:{start:range.start,end:date}}if(value===undefined)setInternal(next);onChange?.(next);if(date.getMonth()!==first.getMonth())changeMonth(date)}
 const range=mode==='range'&&selected&&!(selected instanceof Date)&&!Array.isArray(selected)?selected:null;const isSelected=(d:Date)=>selected instanceof Date?key(selected)===key(d):Array.isArray(selected)?selected.some(x=>key(x)===key(d)):Boolean(range&&(range.start&&key(range.start)===key(d)||range.end&&key(range.end)===key(d)));
 const [focusedKey,setFocusedKey]=useState<string|null>(null),[focusedCell,setFocusedCell]=useState<number|null>(null);
 const firstKey=key(first);
 const controlledMonthKey=month===undefined?null:firstKey;
 const [lastControlledMonthKey,setLastControlledMonthKey]=useState(controlledMonthKey);
 if(controlledMonthKey!==lastControlledMonthKey){
  setLastControlledMonthKey(controlledMonthKey);
  if(controlledMonthKey!==null&&picker!=='day'){
   setPickerYear(first.getFullYear());
   setFocusedCell(null);
  }
 }
 useEffect(()=>()=>{arrowSearch.current=null},[firstKey,picker,minDate,maxDate,isDateDisabled]);
 function focusDay(date:Date,exactOnly=false){
  const dateKey=key(date);
  const targetMonth=createCalendarDate(date.getFullYear(),date.getMonth(),1);
  const monthKey=key(targetMonth);
  pendingFocus.current={dateKey,monthKey,origin:root.current?.ownerDocument.activeElement??null,exactOnly};
  if(monthKey!==firstKey)changeMonth(targetMonth);
  else setFocusedKey(dateKey);
 }
 function moveDayFocus(event:React.KeyboardEvent<HTMLButtonElement>,date:Date){
  const delta:Record<string,number>={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7};
  if(!(event.key in delta))return;
  event.preventDefault();
  const step=delta[event.key],bound=step>0?maxDate:minDate,source=event.currentTarget;
  const bounded=bound!==undefined&&Number.isFinite(bound.getTime());
  let offset=0;
  const findNextEnabledDay=()=>{
   if(arrowSearch.current!==findNextEnabledDay)return;
   arrowSearch.current=null;
   if(source.ownerDocument.activeElement!==source)return;
   for(let steps=0;steps<=400;steps++){
    offset+=step;
    const civil=createCalendarCivilDate(date.getFullYear(),date.getMonth(),date.getDate()+offset);
    if(!Number.isFinite(civil.getTime()))return;
    const next=createCalendarDaySlot(civil);
    if(!next)continue;
    if(outOfRange(next))return;
    if(!isDateDisabled?.(next)){focusDay(next);return;}
   }
   // Only continue toward a supplied boundary, yielding between batches.
   if(bounded){
    arrowSearch.current=findNextEnabledDay;
    requestAnimationFrame(findNextEnabledDay);
   }
  };
  arrowSearch.current=findNextEnabledDay;
  findNextEnabledDay();
 }
 useEffect(()=>{
  const request=pendingFocus.current;
  if(!request||request.monthKey!==firstKey)return;
  pendingFocus.current=null;
  const calendar=root.current;
  if(!calendar)return;
  const {activeElement,body}=calendar.ownerDocument;
  if(activeElement&&activeElement!==body&&activeElement!==request.origin)return;
  const button=calendar.querySelector<HTMLButtonElement>(`[data-date="${request.dateKey}"]:not(:disabled)`)
   ??(request.exactOnly?null:calendar.querySelector<HTMLButtonElement>('[data-date]:not([data-outside]):not(:disabled)'))
   ??calendar.querySelector<HTMLButtonElement>('[data-biu="calendar-title"]');
  button?.focus();
 },[firstKey,focusedKey]);
 useEffect(()=>{
  // A controlled month can commit a different navigation before our request arrives.
  if(pendingFocus.current?.monthKey!==firstKey)pendingFocus.current=null;
 },[firstKey]);
 // Use the label defaults for the first render, then use the browser locale if none was specified.
 const formatLocale=locale??(todayDate?undefined:'en-US');
 const formatters=useMemo(()=>({month:new Intl.DateTimeFormat(formatLocale,{month:'long',year:'numeric'}),full:new Intl.DateTimeFormat(formatLocale,{dateStyle:'full'}),shortMonth:new Intl.DateTimeFormat(formatLocale,{month:'short'}),weekday:new Intl.DateTimeFormat(formatLocale,{weekday:'narrow'}),fullWeekday:new Intl.DateTimeFormat(formatLocale,{weekday:'long'})}),[formatLocale]);
 if(!visible)return <><style href="biu-calendar-v1" precedence="default">{css}</style><div {...props} data-biu="calendar" data-variant={variant} data-pending={fixedWeeks?'fixed':''} aria-busy="true" ref={root}/></>;
 const year=first.getFullYear(),monthIndex=first.getMonth();
 const firstCivil=createCalendarCivilDate(year,monthIndex,1);
 const offset=(firstCivil.getUTCDay()-weekStartsOn+7)%7;const length=createCalendarCivilDate(year,monthIndex+1,0).getUTCDate();const cells=fixedWeeks?42:Math.ceil((offset+length)/7)*7;const today=todayDate;const monthLabel=formatters.month.format(first);const labelDate=formatters.full;const yearStart=Math.floor(pickerYear/12)*12;const title=picker==='day'?monthLabel:picker==='month'?String(pickerYear):`${yearStart} – ${yearStart+11}`;
 const dates=Array.from({length:cells},(_,i)=>createCalendarDaySlot(createCalendarCivilDate(year,monthIndex,i-offset+1)));
 const visibleDates=dates.filter((date): date is Date=>date!==null&&(showOutsideDays||date.getMonth()===monthIndex)&&!disabled(date));
 const selectedDate=visibleDates.find(d=>isSelected(d));
 const todayKey=today?key(today):null;
 const activeTabKey=(focusedKey&&visibleDates.some(d=>key(d)===focusedKey)?focusedKey:null)??(selectedDate?key(selectedDate):null)??(todayKey&&visibleDates.some(d=>key(d)===todayKey)?todayKey:visibleDates[0]?key(visibleDates[0]):null);
 const minCivil=minDate&&createCalendarCivilDate(minDate.getFullYear(),minDate.getMonth(),minDate.getDate());
 const maxCivil=maxDate&&createCalendarCivilDate(maxDate.getFullYear(),maxDate.getMonth(),maxDate.getDate());
 const cellUnavailable=(i:number)=>{
  const year=picker==='year'?yearStart+i:pickerYear;
  const start=picker==='year'?createCalendarCivilDate(year,0,1):createCalendarCivilDate(year,i,1);
  const end=picker==='year'?createCalendarCivilDate(year,11,31):createCalendarCivilDate(year,i+1,0);
  return Boolean((minCivil&&end<minCivil)||(maxCivil&&start>maxCivil));
 };
 const previousEnd=picker==='day'?createCalendarCivilDate(year,monthIndex,0):createCalendarCivilDate((picker==='year'?yearStart:pickerYear)-1,11,31);
 const nextStart=picker==='day'?createCalendarCivilDate(year,monthIndex+1,1):createCalendarCivilDate(picker==='year'?yearStart+12:pickerYear+1,0,1);
 const enabledCells=Array.from({length:12},(_,i)=>i).filter(i=>!cellUnavailable(i));
 const pressedCell=picker==='year'?(first.getFullYear()>=yearStart&&first.getFullYear()<yearStart+12?first.getFullYear()-yearStart:-1):(pickerYear===first.getFullYear()?first.getMonth():-1);
 const activeCell=(focusedCell!==null&&enabledCells.includes(focusedCell)?focusedCell:null)??(enabledCells.includes(pressedCell)?pressedCell:enabledCells[0]??0);
 return <><style href="biu-calendar-v1" precedence="default">{css}</style><div {...props} data-biu="calendar" data-variant={variant} ref={root}><div data-biu="calendar-head"><button type="button" data-biu="calendar-title" data-open={picker==='year'||undefined} aria-label={`${title}, ${picker==='day'?t.chooseMonth:picker==='month'?t.chooseYear:t.backToDays}`} onClick={()=>{pendingFocus.current=null;if(picker==='day')setPickerYear(first.getFullYear());setFocusedCell(null);setPicker(picker==='day'?'month':picker==='month'?'year':'day')}}><span id={titleId}>{title}</span> <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button><div data-biu="calendar-actions">{showTodayButton&&today&&!outOfRange(today)&&picker==='day'&&(first.getMonth()!==today.getMonth()||first.getFullYear()!==today.getFullYear())&&<button type="button" data-biu="calendar-nav" aria-label={t.goToToday} onClick={()=>focusDay(today,true)}>{t.today}</button>}<button type="button" data-biu="calendar-nav" data-nav="prev" aria-label={t.previousMonth} disabled={Boolean(minCivil&&previousEnd<minCivil)} onClick={()=>picker==='day'?changeMonth(createCalendarDate(first.getFullYear(),first.getMonth()-1,1)):setPickerYear(pickerYear-(picker==='year'?12:1))}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button><button type="button" data-biu="calendar-nav" data-nav="next" aria-label={t.nextMonth} disabled={Boolean(maxCivil&&nextStart>maxCivil)} onClick={()=>picker==='day'?changeMonth(createCalendarDate(first.getFullYear(),first.getMonth()+1,1)):setPickerYear(pickerYear+(picker==='year'?12:1))}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button></div></div>{picker!=='day'?<div data-biu="calendar-grid" data-picker={picker} style={{gridTemplateColumns:'repeat(3,1fr)',minHeight:26+(cells/7)*38}}>{Array.from({length:12},(_,i)=>{const year=picker==='year'?yearStart+i:pickerYear;const target=picker==='year'?createCalendarDate(year,first.getMonth(),1):createCalendarDate(year,i,1);const unavailable=cellUnavailable(i);return <button type="button" data-biu="calendar-day" data-cell={i} tabIndex={!unavailable&&i===activeCell?0:-1} key={i} aria-label={picker==='year'?String(year):formatters.month.format(target)} aria-pressed={picker==='year'?year===first.getFullYear():year===first.getFullYear()&&i===first.getMonth()} disabled={unavailable} onFocus={()=>setFocusedCell(i)} onKeyDown={event=>{const delta:Record<string,number>={ArrowLeft:-1,ArrowRight:1,ArrowUp:-3,ArrowDown:3};if(!(event.key in delta))return;event.preventDefault();let next=i+delta[event.key];while(next>=0&&next<12&&cellUnavailable(next))next+=delta[event.key];if(next<0||next>=12||cellUnavailable(next))return;setFocusedCell(next);root.current?.querySelector<HTMLButtonElement>(`[data-cell="${next}"]`)?.focus()}} onClick={()=>{setFocusedCell(null);if(picker==='year'){setPickerYear(year);setPicker('month')}else{changeMonth(target);setPicker('day')}}}><span data-biu="calendar-day-label">{picker==='year'?year:formatters.shortMonth.format(target)}</span></button>})}</div>:(
  <div
   data-biu="calendar-grid"
   key={firstKey}
   role="grid"
   aria-labelledby={titleId}
   aria-multiselectable={mode==='single'?undefined:true}
   style={{'--cal-direction':direction} as React.CSSProperties}
  >
   <div data-biu="calendar-week" role="row">
    {Array.from({length:7},(_,i)=>{
     const date=new Date(2023,0,1+(i+weekStartsOn)%7);
     return <span data-biu="calendar-weekday" role="columnheader" aria-label={formatters.fullWeekday.format(date)} key={i}>
      {formatters.weekday.format(date)}
     </span>;
    })}
   </div>
   {Array.from({length:cells/7},(_,week)=>(
    <div data-biu="calendar-week" role="row" key={week}>
     {dates.slice(week*7,week*7+7).map((date,column)=>{
      const outside=date!==null&&date.getMonth()!==monthIndex;
      if(!date||(outside&&!showOutsideDays))return <div role="gridcell" key={column}/>;
      const dateKey=key(date);
      const isToday=dateKey===todayKey;
      const mark=markedDates[dateKey];
      const dots=typeof mark==='string'?[mark]:mark??[];
      const selectedDay=isSelected(date);
      const inRange=Boolean(range?.start&&range.end&&date>day(range.start)&&date<day(range.end));
      const isDisabled=disabled(date);
      return (
       <div role="gridcell" aria-selected={selectedDay||inRange} aria-disabled={isDisabled||undefined} key={column}>
        <button
         type="button"
         tabIndex={dateKey===activeTabKey?0:-1}
         data-biu="calendar-day"
         data-date={dateKey}
         data-outside={outside||undefined}
         data-today={isToday||undefined}
         data-selected={selectedDay||undefined}
         data-in-range={inRange||undefined}
         data-cap-start={(column===0||(!showOutsideDays&&!outside&&date.getDate()===1))||undefined}
         data-cap-end={(column===6||(!showOutsideDays&&!outside&&date.getDate()===length))||undefined}
         data-range-start={Boolean(range?.start&&range.end&&dateKey===key(range.start)&&key(range.start)!==key(range.end))||undefined}
         data-range-end={Boolean(range?.start&&range.end&&dateKey===key(range.end)&&key(range.start)!==key(range.end))||undefined}
         aria-current={isToday?'date':undefined}
         aria-label={`${labelDate.format(date)}${isToday?t.todaySuffix:''}${dots.length?t.hasEventsSuffix:''}`}
         disabled={isDisabled}
         onFocus={()=>{pendingFocus.current=null;setFocusedKey(dateKey)}}
         onBlur={()=>{arrowSearch.current=null}}
         onKeyDown={event=>moveDayFocus(event,date)}
         onClick={()=>choose(date)}
        >
         <span data-biu="calendar-day-label">{date.getDate()}</span>
         {dots.length>0&&<span data-biu="calendar-dots" aria-hidden="true">{dots.slice(0,3).map((c,j)=><i key={j} style={{background:c}}/>)}</span>}
        </button>
       </div>
      );
     })}
    </div>
   ))}
  </div>
 )}</div></>;
}
