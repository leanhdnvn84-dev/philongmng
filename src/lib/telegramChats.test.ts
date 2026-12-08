import { describe, it, expect } from 'vitest'
import { chatsFromUpdates } from './telegramChats'

describe('chatsFromUpdates', () => {
  it('lấy các chat khác nhau, bỏ trùng và giữ tên nhóm', () => {
    const r = chatsFromUpdates([
      { update_id: 1, message: { chat: { id: -1001234, title: 'Phi Long Building', type: 'supergroup' } } },
      { update_id: 2, message: { chat: { id: -1001234, title: 'Phi Long Building', type: 'supergroup' } } },
      { update_id: 3, message: { chat: { id: 555, first_name: 'An', last_name: 'Nguyễn', type: 'private' } } },
    ])
    expect(r).toEqual([
      { id: '-1001234', title: 'Phi Long Building', type: 'supergroup' },
      { id: '555', title: 'An Nguyễn', type: 'private' },
    ])
  })

  it('bỏ qua cập nhật không có chat, và đầu vào không phải mảng', () => {
    expect(chatsFromUpdates([{ update_id: 1, callback_query: {} }])).toEqual([])
    expect(chatsFromUpdates(undefined)).toEqual([])
  })
})
