export type Item = {
    id?: number,
    public?: boolean,
    layer: number,
    x: number,
    y: number,
    height: number,
    width: number,
    rotation: number,
    comment?: string,
    creatorName?: string,
    fileId: number
}

export type Role = "admin" | "user"