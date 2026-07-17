export const defaultSceneProject = {
    id: "project_mrjzxgfs_g88ux2",
    name: "新增场景",
    tags: ["本地"],
    thumbnail: "",
    sceneId: "scene_mrjzxgfs_gqc4in",
    createdAt: "2026-07-14T01:52:18.040Z",
    updatedAt: "2026-07-14T01:52:18.040Z",
};

export const defaultSceneData = {
    id: "scene_mrjzxgfs_gqc4in",
    projectId: "project_mrjzxgfs_g88ux2",
    models: [
        {
            id: "obj_mrjzxgfs_0008ll",
            name: "默认立方体",
            type: "box",
            nodeType: "mesh",
            parentId: null,
            children: [],
            position: {
                x: 0,
                y: 0.5,
                z: 0,
            },
            rotation: {
                x: 0,
                y: 0,
                z: 0,
            },
            scale: {
                x: 1,
                y: 1,
                z: 1,
            },
            material: {
                color: "#0000ff",
                symbol: "",
                label: "默认立方体",
                shape: "",
            },
            source: null,
            dataBindings: [
                {
                    id: "device-001-device-001",
                    displayName: "a",
                    propName: "a",
                    type: "text",
                    placeholder: "",
                    value: 42,
                    binding: {
                        deviceId: "device-001",
                        deviceName: "新智慧园区",
                        deviceNo: "device-001",
                        identifier: "device-001",
                        propertyId: "device-001-property",
                        propertyName: "新智慧园区",
                    },
                },
            ],
            events: [
                {
                    id: "event_mrjzxtnm_ooe2zh",
                    name: "事件1",
                    triggerType: "valueChange",
                    actionType: "customFunction",
                    code: "console.log(\"值变化事件\", context.object.a || 0)\r\nhet3d.setValue({\r\n  id: context.object.id,\r\n  materialColor: context.object.a > 50 ? '#00ff00' :'#ff0000'\r\n})",
                },
            ],
            animations: [],
            metadata: null,
            visible: true,
            locked: false,
            a: 42,
        },
    ],
    hierarchy: [],
    camera: {
        position: {
            x: 5,
            y: 5,
            z: 6,
        },
        target: {
            x: 0,
            y: 0.5,
            z: 0,
        },
        near: 0.0009,
        far: 1000,
    },
    canvas: {
        backgroundColor: "#f5f7fb",
        showGrid: true,
        showAxes: true,
        axesSize: 3,
    },
    lights: {
        ambient: {
            color: "#ffffff",
            intensity: 0.6,
        },
        directional: {
            color: "#ffffff",
            intensity: 0.7,
            position: {
                x: 4,
                y: 8,
                z: 5,
            },
        },
    },
    animationSettings: {
        enabled: true,
        globalSpeed: 1,
        pauseWhenHidden: true,
    },
    httpsConfig: {
        enabled: false,
        method: "GET",
        url: "",
        headers: "{}",
        query: "{}",
        body: "{}",
        processor:
            'function handleMessage(e) {\n  return Array.isArray(e) ? e\n    .filter((item) => item?.dataId && Object.prototype.hasOwnProperty.call(item, "value"))\n    .map((item) => ({\n      dataId: String(item.dataId),\n      value: item.value,\n    })) : []\n}',
        intervalSeconds: 10,
        useMockData: true,
    },
    editorState: {
        selectedIds: [],
        transformMode: "translate",
    },
    updatedAt: "2026-07-14T01:52:18.040Z",
    sceneId: "scene_mrjzxgfs_gqc4in",
    mode: "view",
};

export default {
    project: defaultSceneProject,
    scene: defaultSceneData,
};
