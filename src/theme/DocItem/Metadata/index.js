import React from 'react';
import {PageMetadata} from '@docusaurus/theme-common';
import {useDoc} from '@docusaurus/plugin-content-docs/client';

export default function DocItemMetadata() {
  const {metadata, frontMatter, assets} = useDoc();
  const lastUpdatedAt = metadata.lastUpdatedAt
    ? new Date(metadata.lastUpdatedAt).toISOString()
    : undefined;

  return (
    <PageMetadata
      title={metadata.title}
      description={metadata.description}
      keywords={frontMatter.keywords}
      image={assets.image ?? frontMatter.image}>
      <meta property="og:type" content="article" />
      {lastUpdatedAt && (
        <meta property="article:modified_time" content={lastUpdatedAt} />
      )}
      {metadata.tags.map((tag) => (
        <meta key={tag.label} property="article:tag" content={tag.label} />
      ))}
    </PageMetadata>
  );
}
