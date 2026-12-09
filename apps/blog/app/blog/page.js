import Link from 'next/link';
import { POSTS } from '../posts';

export default function Blog() {
  return (
    <div className="container-lg">
      <h2 className="section-title mb-4">Our Recent Blog</h2>
      <div className="row g-4">
        {POSTS.map((p) => (
          <div className="col-md-4" key={p.slug}>
            <article className="post-item card border-0 shadow-sm p-3 h-100">
              {/* Same zone: next/link, a soft navigation */}
              <Link href={`/blog/${p.slug}`}>
                <img src={`/blog/images/${p.image}`} alt="" className="card-img-top" />
              </Link>
              <div className="card-body">
                <div className="post-meta d-flex text-uppercase gap-3 my-2 small">
                  <span>{p.date}</span>
                  <span>{p.category}</span>
                </div>
                <h3 className="post-title fs-5">
                  <Link href={`/blog/${p.slug}`} className="text-decoration-none">{p.title}</Link>
                </h3>
                <p>{p.excerpt}</p>
              </div>
            </article>
          </div>
        ))}
      </div>
    </div>
  );
}
