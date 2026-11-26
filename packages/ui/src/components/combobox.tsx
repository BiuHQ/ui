'use client';
import { useMemo, useRef, type ReactNode } from 'react';
import { TagInput, type TagInputOption, type TagInputProps } from './tag-input';

export type ComboboxOption = TagInputOption & { avatar?: boolean | string; color?: string };
export type ComboboxProps = Omit<TagInputProps, 'options' | 'onChange' | 'onCreate' | 'comboboxBehavior'> & {
  options: readonly ComboboxOption[];
  onChange?: (value: string[], options: ComboboxOption[]) => void;
  onCreate?: (text: string) => ComboboxOption | void;
};

function renderOptionIcon(option: ComboboxOption): ReactNode {
  if (option.icon) return option.icon;
  if (option.avatar) return typeof option.avatar === 'string'
    ? <img src={option.avatar} alt="" style={{width:20,height:20,borderRadius:'50%'}}/>
    : <span data-biu="combobox-avatar" style={{display:'grid',placeItems:'center',width:20,height:20,borderRadius:'50%',background:'var(--biu-combobox-avatar-background, #ececec)',color:'var(--biu-combobox-avatar-color, inherit)',fontSize:'var(--biu-combobox-avatar-font-size, 8px)',lineHeight:1}}>{option.label.split(/\s+/).slice(0,2).map(part=>part[0]).join('').toUpperCase()}</span>;
  if (option.color) return <span style={{width:8,height:8,borderRadius:'50%',background:option.color}}/>;
}

export function Combobox({ options, onChange, onCreate, ...props }: ComboboxProps) {
  const created = useRef<ComboboxOption[]>([]);
  const mappedOptions = useMemo(() => options.map(option => ({ ...option, icon: renderOptionIcon(option) })), [options]);
  return <TagInput {...props} comboboxBehavior options={mappedOptions} onCreate={text => {
    const raw = onCreate?.(text) || {value:text,label:text};
    const option = { ...raw, icon: renderOptionIcon(raw) };
    created.current = [...created.current.filter(item => item.value !== raw.value), raw];
    return option;
  }} onChange={value => onChange?.(value, value.map(item => options.find(option => option.value === item) ?? created.current.find(option => option.value === item) ?? { value: item, label: item }))}/>;
}
