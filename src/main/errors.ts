/** 사용자에게 그대로 보여줘도 되는 오류. 그 밖의 오류는 내용을 숨기고 로그로만 남긴다. */
export class UserError extends Error {}

export class NotFoundError extends UserError {
  constructor() {
    super('이미 삭제된 항목이에요.')
  }
}
