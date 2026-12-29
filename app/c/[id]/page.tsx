import { CourseApp } from '@/components/course/course-app'
import { PRESET_FOUR } from '@/lib/mock-data'

export default async function SharedCoursePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (id !== 'sample') return <CourseApp initial={{ screen: 'broken' }} />
  return (
    <CourseApp
      initial={{
        screen: 'result',
        resultMode: 'shared',
        places: PRESET_FOUR,
        departure: { mode: 'set', hour: 13, minute: 20 },
      }}
    />
  )
}
