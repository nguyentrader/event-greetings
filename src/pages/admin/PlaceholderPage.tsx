import { Sparkles } from 'lucide-react'
import PageHeading from '../../components/common/PageHeading'

interface PlaceholderPageProps {
  title: string
  description: string
}

export default function PlaceholderPage({
  title,
  description,
}: PlaceholderPageProps) {
  return (
    <>
      <PageHeading
        eyebrow="WORKSPACE"
        title={title}
        description={description}
      />

      <div className="panel placeholder-panel">
        <div className="placeholder-icon">
          <Sparkles size={27} />
        </div>

        <h2>Coming soon</h2>

        <p>
          This section will be implemented in the next development phase.
        </p>
      </div>
    </>
  )
}