import { Html, Head, Main, NextScript } from 'next/document';

export default function Document() {
  return (
    <Html lang="en">
      <Head>
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <meta name="description" content="Smart Inventory Management System with JIT Approach" />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
