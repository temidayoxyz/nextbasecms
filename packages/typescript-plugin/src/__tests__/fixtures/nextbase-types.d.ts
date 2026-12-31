declare type RawNextbaseComponent = {
  clientProps?: object
  exportName?: string
  path: string
  serverProps?: object
}

declare type NextbaseComponent = false | RawNextbaseComponent | string

declare type CustomComponent = NextbaseComponent

declare interface FieldConfig {
  admin?: {
    components?: {
      Cell?: NextbaseComponent
      Description?: NextbaseComponent
      Field?: NextbaseComponent
      Label?: NextbaseComponent
    }
  }
  name: string
  type: string
}

declare interface AdminConfig {
  components?: {
    actions?: CustomComponent[]
    graphics?: {
      Icon?: NextbaseComponent
      Logo?: NextbaseComponent
    }
    Nav?: NextbaseComponent
    views?: Record<
      string,
      {
        Component?: NextbaseComponent
        path?: string
      }
    >
  }
}
