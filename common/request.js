import { BASE_URL } from './config'
import { getToken } from './auth'

/**
 * 统一请求封装：自动携带 tdzcfTOKEN 请求头
 * 后端返回 { code: 200, msg, data } 规范
 */
export function request(path, method = 'GET', data = null) {
  return new Promise((resolve, reject) => {
    uni.request({
      url: BASE_URL + path,
      method,
      data: data || undefined,
      header: { 'tdzcfTOKEN': getToken() || '', 'Content-Type': 'application/json' },
      success: (res) => {
        const body = res.data
        if (body && body.code === 200) {
          resolve(body)
        } else {
          reject(body || { code: res.statusCode, msg: '请求失败' })
        }
      },
      fail: (err) => reject({ code: -1, msg: '网络异常：' + (err.errMsg || '') })
    })
  })
}
