import filter from 'leo-profanity'
import { flatWords } from 'russian-bad-words'

filter.loadDictionary('en')
filter.add(flatWords)

export default function cleanProfanity(text) {
  // Tokenize words to also handle punctuation that leo-profanity does not split.
  return text.replace(/[\p{L}\p{N}]+/gu, (word) => filter.clean(word))
}
