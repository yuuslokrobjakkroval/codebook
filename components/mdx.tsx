import defaultMdxComponents from 'fumadocs-ui/mdx';
import { Step, Steps } from 'fumadocs-ui/components/steps';
import { Tab, Tabs } from 'fumadocs-ui/components/tabs';
import { AtomIcon, BracesIcon, CodeIcon, DatabaseIcon, FileCodeIcon, GitBranchIcon, PaletteIcon, ServerIcon, TerminalIcon } from 'lucide-react';
import type { MDXComponents } from 'mdx/types';
import { TryIt } from './try-it';
import { Quiz } from './quiz';

export function getMDXComponents(components?: MDXComponents) {
  return {
    ...defaultMdxComponents,
    Step,
    Steps,
    Tab,
    Tabs,
    TryIt,
    Quiz,
    // course icons, usable in MDX as e.g. <Card icon={<GitBranchIcon />} />
    AtomIcon,
    BracesIcon,
    CodeIcon,
    DatabaseIcon,
    FileCodeIcon,
    GitBranchIcon,
    PaletteIcon,
    ServerIcon,
    TerminalIcon,
    ...components,
  } satisfies MDXComponents;
}

export const useMDXComponents = getMDXComponents;

declare global {
  type MDXProvidedComponents = ReturnType<typeof getMDXComponents>;
}
