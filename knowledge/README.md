# LifeGuide knowledge corpus

This directory contains normalized summaries of public information from official
Polish government sources. It is the initial data source for the LifeGuide Amazon
Bedrock Knowledge Base prototype.

## Important limitations

- The documents provide general administrative information, not legal or medical advice.
- Rules can depend on citizenship, residence status, family situation, municipality,
  and the date of an application.
- Every generated answer should cite the original source and show when the source
  was last verified.
- If the retrieved material does not clearly support an answer, the application
  should say so and direct the user to the responsible authority.
- Do not upload personal data to this corpus.

## Files

- `pesel-for-foreigners.md` — obtaining a PESEL number when living in Poland.
- `residence-registration-for-foreigners.md` — permanent or temporary address registration.
- `school-enrollment-for-foreign-children.md` — general school admission guidance.
- `healthcare-eu-efta-uk.md` — access to public healthcare for eligible people
  insured in the EU, EFTA, or the United Kingdom.

Each source document has a matching Bedrock sidecar file:

```text
document.md
document.md.metadata.json
```

The sidecar attributes are available for retrieval filtering. They are not included
in the embedding by default.

## Provenance

The Markdown files are concise normalized summaries, not verbatim copies. Always
follow the `Source` link in the relevant file for authoritative and complete details.

Corpus last reviewed: **2026-07-25**.

