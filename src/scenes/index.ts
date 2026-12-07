import type React from 'react';
import type {SceneProps} from '../types';
import {Browser, Checklist, Compare, Day, Hook, ImageScene, Profile, Repo, Stat} from './cards';
import {Code, Phone, Replace, Ring, Social, Steps, Store} from './explainer';
import {Chart, Clip, Cta, Kpis, Logo, Offer, Product, Testimonial} from './marketing';
import {Comment, Event, Flow, Follow, Star, Terminal} from './motion';

/** Every `show.type` a script can use. Keep GUIDE.md in step when adding one. */
export const SCENES: Record<string, React.FC<SceneProps>> = {
	// statements and numbers
	hook: Hook,
	text: Hook,
	stat: Stat,
	ring: Ring,
	kpis: Kpis,
	chart: Chart,
	compare: Compare,
	replace: Replace,
	// explainers
	day: Day,
	profile: Profile,
	repo: Repo,
	browser: Browser,
	image: ImageScene,
	clip: Clip,
	phone: Phone,
	checklist: Checklist,
	steps: Steps,
	flow: Flow,
	event: Event,
	terminal: Terminal,
	code: Code,
	store: Store,
	// marketing
	product: Product,
	offer: Offer,
	testimonial: Testimonial,
	logo: Logo,
	cta: Cta,
	// engagement endings
	follow: Follow,
	social: Social,
	comment: Comment,
	star: Star,
};
