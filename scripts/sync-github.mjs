// Refreshes src/data/generated/github.json from the GitHub GraphQL API.
// Needs the GitHub CLI, signed in:  npm run sync:github
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const gql = (query) =>
  JSON.parse(execFileSync('gh', ['api', 'graphql', '-f', `query=${query}`], { encoding: 'utf8' })).data;

const me = gql(`{ viewer { login createdAt followers { totalCount }
  repositories(first: 100, ownerAffiliations: OWNER, privacy: PUBLIC, orderBy: {field: PUSHED_AT, direction: DESC}) {
    nodes { name description url homepageUrl pushedAt isFork stargazerCount
      primaryLanguage { name color }
      languages(first: 8, orderBy: {field: SIZE, direction: DESC}) { edges { size node { name color } } } } } } }`).viewer;

const days = [];
const totals = { commits: 0, pullRequests: 0, issues: 0, reviews: 0, repositories: 0 };
const perRepo = {};
const start = new Date(me.createdAt);
const now = new Date();
for (let from = new Date(Date.UTC(start.getUTCFullYear(), 0, 1)); from < now; from = new Date(Date.UTC(from.getUTCFullYear() + 1, 0, 1))) {
  const to = new Date(Math.min(Date.UTC(from.getUTCFullYear(), 11, 31, 23, 59, 59), now.getTime()));
  const c = gql(`{ viewer { contributionsCollection(from: "${from.toISOString()}", to: "${to.toISOString()}") {
    totalCommitContributions totalPullRequestContributions totalIssueContributions
    totalPullRequestReviewContributions totalRepositoryContributions
    contributionCalendar { weeks { contributionDays { date contributionCount } } }
    commitContributionsByRepository(maxRepositories: 100) { repository { name isPrivate } contributions { totalCount } } } } }`)
    .viewer.contributionsCollection;
  totals.commits += c.totalCommitContributions;
  totals.pullRequests += c.totalPullRequestContributions;
  totals.issues += c.totalIssueContributions;
  totals.reviews += c.totalPullRequestReviewContributions;
  totals.repositories += c.totalRepositoryContributions;
  for (const w of c.contributionCalendar.weeks)
    for (const d of w.contributionDays) days.push([d.date, d.contributionCount]);
  for (const r of c.commitContributionsByRepository)
    if (!r.repository.isPrivate) perRepo[r.repository.name] = (perRepo[r.repository.name] ?? 0) + r.contributions.totalCount;
}

const first = me.createdAt.slice(0, 10);
const today = now.toISOString().slice(0, 10);
const calendar = days.filter(([d]) => d >= first && d <= today);

const langs = {};
for (const r of me.repositories.nodes)
  if (!r.isFork) for (const e of r.languages.edges) {
    langs[e.node.name] ??= { name: e.node.name, color: e.node.color, bytes: 0 };
    langs[e.node.name].bytes += e.size;
  }

writeFileSync(
  new URL('../src/data/generated/github.json', import.meta.url),
  JSON.stringify({
    login: me.login,
    since: first,
    syncedAt: today,
    followers: me.followers.totalCount,
    totals: { ...totals, contributions: calendar.reduce((s, [, n]) => s + n, 0) },
    calendar,
    repos: me.repositories.nodes.filter((r) => !r.isFork).map((r) => ({
      name: r.name, description: r.description, url: r.url, homepage: r.homepageUrl || null,
      pushedAt: r.pushedAt.slice(0, 10), language: r.primaryLanguage?.name ?? null,
      languageColor: r.primaryLanguage?.color ?? null, commits: perRepo[r.name] ?? 0,
    })),
    languages: Object.values(langs).sort((a, b) => b.bytes - a.bytes),
  }),
);
console.log(`github.json: ${calendar.length} days, ${calendar.reduce((s, [, n]) => s + n, 0)} contributions`);
