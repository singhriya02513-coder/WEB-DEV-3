const MOODS = [
  { id: 'thriller', label: 'Thriller', hint: 'Tense and twisty' },
  { id: 'sci-fi', label: 'Sci-Fi', hint: 'Big ideas, bigger worlds' },
  { id: 'romance', label: 'Romance', hint: 'Soft and warm' },
  { id: 'comedy', label: 'Comedy', hint: 'Just make me laugh' },
  { id: 'action', label: 'Action', hint: 'High energy' },
  { id: 'horror', label: 'Horror', hint: 'Lights off' },
  { id: 'drama', label: 'Drama', hint: 'Something real' },
  { id: 'family', label: 'Family', hint: 'Watch with everyone' },
  { id: 'mystery', label: 'Mystery', hint: 'Whodunit' },
  { id: 'feel-good', label: 'Feel good', hint: 'Leave me smiling' },
]

export default function MoodPicker({ selected, onSelect }) {
  return (
    <div className="flex flex-wrap gap-2">
      {MOODS.map((mood) => {
        const active = selected === mood.id
        return (
          <button
            key={mood.id}
            type="button"
            onClick={() => onSelect?.(mood.id)}
            title={mood.hint}
            className={`rounded-full border px-4 py-2 text-sm transition-colors ${
              active
                ? 'border-cine-red bg-cine-red text-white'
                : 'border-white/10 bg-cine-card text-cine-muted hover:border-cine-red/50 hover:text-cine-text'
            }`}
          >
            {mood.label}
          </button>
        )
      })}
    </div>
  )
}
