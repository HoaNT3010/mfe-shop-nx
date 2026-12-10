import Link from 'next/link';
import { notFound } from 'next/navigation';
import { urlWithState } from '@shop/contracts';
import { POSTS } from '../../posts';

// A deep link into another zone: the URL contract builds (and validates) the query,
// and a plain <a> makes a full page load into the shop, which reads the URL and opens filtered.
function shopLink({ category, q }) {
  const url = urlWithState('/', { category, q });
  return url.pathname + url.search;
}

export function generateStaticParams() {
  return POSTS.map((p) => ({ slug: p.slug }));
}

export default async function Post({ params }) {
  const { slug } = await params;
  const post = POSTS.find((p) => p.slug === slug);
  if (!post) notFound();
  return (
    <div className="container-lg" style={{ maxWidth: 760 }}>
      <Link href="/blog">← All posts</Link>
      <h1 className="my-3">{post.title}</h1>
      <p className="text-uppercase small text-body-secondary">{post.date} · {post.category}</p>
      <img src={`/blog/images/${post.image}`} alt="" className="img-fluid rounded mb-4" />
      <p>{post.excerpt}</p>
      {post.shop && (
        <p className="p-3 bg-light rounded-3">
          <strong>Shop this post: </strong>
          {/* Another zone: a plain <a>, never next/link */}
          <a href={shopLink(post.shop)} data-deep-link>
            {post.shop.label} →
          </a>
          <span className="d-block small text-body-secondary">
            Opens <code>{shopLink(post.shop)}</code>: the shop reads the category and search from the URL.
          </span>
        </p>
      )}
      <p>
        This page is rendered on the server by the blog zone, a separate Next.js app.
        Links inside the blog use next/link (soft navigation). The Shop link in the
        header is a plain &lt;a&gt;, so going back to the shop is a full page load.
      </p>
    </div>
  );
}
