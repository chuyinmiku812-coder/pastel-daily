// 앱에 함께 묶이는 패키지의 라이선스 전문을 모아 설치 폴더에 넣는다.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'

const BUNDLED = ['react', 'react-dom', 'scheduler', 'lucide-react', 'pretendard', 'zod']
const root = new URL('../', import.meta.url)

/** 패키지에 라이선스 파일이 없으면 공식 저장소에서 받아 둔 build/licenses의 파일을 쓴다. */
function licenseOf(name) {
  const directory = new URL(`node_modules/${name}/`, root)
  const file = readdirSync(directory).find((entry) => /^licen[cs]e/i.test(entry))
  const path = file ? new URL(file, directory) : new URL(`build/licenses/${name}.txt`, root)
  if (!existsSync(path)) throw new Error(`${name}의 라이선스 파일을 찾을 수 없습니다.`)
  return readFileSync(path, 'utf8').trim()
}

const sections = BUNDLED.map((name) => {
  const { version } = JSON.parse(
    readFileSync(new URL(`node_modules/${name}/package.json`, root), 'utf8')
  )
  return `${name} ${version}\n${'='.repeat(60)}\n${licenseOf(name)}`
})

writeFileSync(new URL('build/THIRD_PARTY_LICENSES.txt', root), `${sections.join('\n\n\n')}\n`)
