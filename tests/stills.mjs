import sharp from 'sharp'
import assert from 'node:assert/strict'
import { stills } from '../trailer/edit.mjs'

export async function shots() {
  for (const [, , name] of [...stills, [0, 0, 'poster'], [0, 0, 'cover'], [0, 0, 'share']]) {
    const file = sharp('site/media/' + name + '.jpg')
    const info = await file.metadata()
    const size = name === 'share' ? [1200, 630] : name === 'poster' ? [1600, 900] : [1920, 1080]
    assert.deepEqual([info.width, info.height], size, name)
    const stats = await file.stats()
    assert.ok(
      stats.channels.every((channel) => channel.stdev > 25),
      name + ' is not blank'
    )
  }
}
