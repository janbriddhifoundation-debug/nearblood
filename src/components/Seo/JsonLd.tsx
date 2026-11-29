// Structured data for search engines. "<" is escaped so the JSON can never close the script tag.
const JsonLd = ({data}: {data: object | object[]}) => <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify(data).replace(/</g, "\\u003c")}} />;

export default JsonLd;
