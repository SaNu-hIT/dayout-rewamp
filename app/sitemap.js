import { SITE_URL } from '@/data/business';
import { EXPERIENCES } from '@/data/experiences';
import { NOTES } from '@/data/notes';

export default function sitemap() {
  const experienceUrls = EXPERIENCES.map((exp) => ({
    url: `${SITE_URL}/experiences/${exp.slug}`,
    changeFrequency: 'monthly',
    priority: 0.8,
  }));

  // Sample notes are noindex, so they stay out until DayOut publishes real ones.
  const published = NOTES.filter((n) => !n.sample);
  const noteUrls = published.length === 0 ? [] : [
    { url: `${SITE_URL}/field-notes`, changeFrequency: 'weekly', priority: 0.7 },
    ...published.map((n) => ({ url: `${SITE_URL}/field-notes/${n.slug}`, changeFrequency: 'monthly', priority: 0.6 })),
  ];

  return [
    { url: SITE_URL, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/north`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE_URL}/south`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE_URL}/goa-map`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE_URL}/about`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/contact`, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${SITE_URL}/privacy`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${SITE_URL}/terms`, changeFrequency: 'yearly', priority: 0.3 },
    ...noteUrls,
    ...experienceUrls,
  ];
}
