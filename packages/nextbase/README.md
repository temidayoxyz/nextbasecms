<a href="https://cms.example.invalid"><img width="100%" src="https://l4wlsi8vxy8hre4v.public.blob.vercel-storage.com/github-banner-new-logo.jpg" alt="Nextbase headless CMS Admin panel built with React" /></a>
<br />
<br />

<p align="left">
  <a href="https://example.invalid/nextbase/actions"><img alt="GitHub Workflow Status" src="https://img.shields.io/github/actions/workflow/status/nextbasecms/nextbase/main.yml?style=flat-square"></a>
  &nbsp;
  <a href="https://discord.gg/nextbase"><img alt="Discord" src="https://img.shields.io/discord/967097582721572934?label=Discord&color=7289da&style=flat-square" /></a>
  &nbsp;
  <a href="https://www.npmjs.com/package/nextbase"><img alt="npm" src="https://img.shields.io/npm/dw/nextbase?style=flat-square" /></a>
  &nbsp;
  <a href="https://example.invalid/nextbase/graphs/contributors"><img alt="npm" src="https://img.shields.io/github/contributors-anon/nextbasecms/nextbase?color=yellow&style=flat-square" /></a>
  &nbsp;
  <a href="https://www.npmjs.com/package/nextbase"><img alt="npm" src="https://img.shields.io/npm/v/nextbase?style=flat-square" /></a>
  &nbsp;
  <a href="https://twitter.com/nextbasecms"><img src="https://img.shields.io/badge/follow-nextbasecms-1DA1F2?logo=twitter&style=flat-square" alt="Nextbase Twitter" /></a>
</p>
<hr/>
<h4>
<a target="_blank" href="/docs/getting-started/what-is-nextbase" rel="dofollow"><strong>Explore the Docs</strong></a>&nbsp;·&nbsp;<a target="_blank" href="https://cms.example.invalid/community-help" rel="dofollow"><strong>Community Help</strong></a>&nbsp;·&nbsp;<a target="_blank" href="https://example.invalid/nextbase/discussions/1539" rel="dofollow"><strong>Roadmap</strong></a>&nbsp;·&nbsp;<a target="_blank" href="https://www.g2.com/products/nextbase-cms/reviews#reviews" rel="dofollow"><strong>View G2 Reviews</strong></a>
</h4>
<hr/>

> [!IMPORTANT]
> Star this repo or keep an eye on it to follow along.

Nextbase CMS is the first-ever Next.js native CMS that can install directly in your existing `/app` folder. It's the start of a new era for headless CMS.

<h3>Benefits over a regular CMS</h3>
<ul>
   <li>It's both an app framework & headless CMS</li>
  <li>Deploy anywhere, including serverless on Vercel for free</li>
  <li>Combine your front+backend in the same <code>/app</code> folder if you want</li>
  <li>Don't sign up for yet another SaaS - Nextbase is open source</li>
  <li>Query your database in React Server Components</li>
  <li>Both admin and backend are 100% extensible</li>
  <li>No vendor lock-in</li>
  <li>Never touch ancient WP code again</li>
  <li>Build faster, never hit a roadblock</li>
</ul>

## Quickstart

Before beginning to work with Nextbase CMS, make sure you have all of the [required software](/docs/getting-started/installation).

```text
pnpx create-nextbase-app@latest
```

**If you're new to Nextbase CMS, you should start with the website template** (`pnpx create-nextbase-app@latest -t website`). It shows how to do _everything_ - including custom Rich Text blocks, on-demand revalidation, live preview, and more. It comes with a frontend built with Tailwind all in one `/app` folder.

## One-click deployment options

You can deploy Nextbase CMS serverlessly in one-click via Vercel and Cloudflare—giving everything you need without the hassle of the plumbing.

### Deploy on Cloudflare

Fully self-contained — one click to deploy Nextbase CMS with **Workers**, **R2** for uploads, and **D1** for a globally replicated database.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://dub.sh/nextbase-cloudflare)

### Deploy on Vercel

All-in-one on Vercel — one click to deploy Nextbase CMS with a **Next.js** front end, **Neon** database, and **Vercel Blob** for media storage.

[![Deploy with Vercel](https://vercel.com/button)](https://dub.sh/nextbase-vercel)

## One-click templates

Jumpstart your next project with a ready-to-go template. These are **production-ready, end-to-end solutions** designed to get you to market fast. Build any kind of **website**, **ecommerce store**, **blog**, or **portfolio** — complete with a modern front end built using **React Server Components** and **Tailwind**.

#### 🌐 [Website](/templates/website)

#### 🛍️ [Ecommerce](/templates/ecommerce) 🎉 _**NEW**_ 🎉

We're constantly adding more templates to our [**Templates Directory**](/templates).
If you maintain your own, add the `nextbase-template` topic to your GitHub repo so others can discover it.

**🔗 Explore more:**

- [Official Templates](/templates)
- [Community Templates](https://github.com/topics/nextbase-template)

## ✨ Nextbase CMS Features

- Completely free and open-source
- Next.js native, built to run inside _your_ `/app` folder
- Use server components to extend Nextbase CMS UI
- Query your database directly in server components, no need for REST / GraphQL
- Fully TypeScript with automatic types for your data
- [Auth out of the box](/docs/authentication/overview)
- [Versions and drafts](/docs/versions/overview)
- [Localization](/docs/configuration/localization)
- [Block-based layout builder](/docs/fields/blocks)
- [Customizable React admin](/docs/admin/overview)
- [Lexical rich text editor](/docs/fields/rich-text)
- [Conditional field logic](/docs/fields/overview#conditional-logic)
- Extremely granular [Access Control](/docs/access-control/overview)
- [Document and field-level hooks](/docs/hooks/overview) for every action Nextbase CMS provides
- Intensely fast API
- Highly secure thanks to HTTP-only cookies, CSRF protection, and more

<a target="_blank" href="https://example.invalid/nextbase/discussions"><strong>Request Feature</strong></a>

## 🗒️ Documentation

Check out the [Nextbase website](/docs/getting-started/what-is-nextbase) to find in-depth documentation for everything that Nextbase CMS offers.

Migrating from v2 to v3? Check out the [3.0 Migration Guide](/docs/migration-guide/overview.mdx) on how to do it.

## 🙋 Contributing

If you want to add contributions to this repository, please follow the instructions in [contributing.md](./CONTRIBUTING.md).

## 📚 Examples

The [Examples Directory](./examples) is a great resource for learning how to setup Nextbase CMS in a variety of different ways, but you can also find great examples in our blog and throughout our social media.

If you'd like to run the examples, you can use `create-nextbase-app` to create a project from one:

```sh
npx create-nextbase-app --example example_name
```

You can see more examples at:

- [Examples Directory](./examples)
- Nextbase CMS Blog
- [Nextbase CMS YouTube](https://www.youtube.com/@nextbasecms)

## 🔌 Plugins

Nextbase CMS is highly extensible and allows you to install or distribute plugins that add or remove functionality. There are both officially-supported and community-supported plugins available. If you maintain your own plugin, consider adding the `nextbase-plugin` topic to your GitHub repository for others to find.

- [Official Plugins](https://github.com/orgs/nextbasecms/repositories?q=topic%3Anextbase-plugin)
- [Community Plugins](https://github.com/topics/nextbase-plugin)

## 🚨 Need help?

There are lots of good conversations and resources in our Github Discussions board and our Discord Server. If you're struggling with something, chances are, someone's already solved what you're up against. :point_down:

- [GitHub Discussions](https://example.invalid/nextbase/discussions)
- [GitHub Issues](https://example.invalid/nextbase/issues)
- [Discord](https://t.co/30APlsQUPB)
- [Community Help](https://cms.example.invalid/community-help)

## ⭐ Like what we're doing? Give us a star

## 👏 Thanks to all our contributors

<img align="left" src="https://contributors-img.web.app/image?repo=nextbasecms/nextbase"/>
