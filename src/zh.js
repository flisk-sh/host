// Simplified Chinese copy for the home page at /zh/. Machine-written: a native read is still needed.
export const ZH_LABEL = { use: '推荐使用', card: '需要银行卡', paid: '付费', limited: '有限制', unchecked: '未试用' };

export const ZH_HOSTS = {
  e2b: {
    size: '基础模板为 2 vCPU，免费版最多 8 vCPU、8 GB，可同时运行 10 个沙箱',
    why: '我们第一个实际运行成功的选项。2026-11-13，fleet 的 E2B 提供方通过了完整的真实账号检查（启动、带环境变量、工作目录和超时的运行、文件读写、停止），同一天六个智能体在六个真实提供方上运行，E2B 是其中之一。Ship 向 fleet 请求 2 vCPU / 4 GB 的公开 Pod 而不指定提供方，因此当 E2B 是其密钥覆盖的最便宜提供方时，ship 部署就运行在 E2B 上。E2B 不是 Docker 主机：fleet 直接调用它的沙箱 API，无需运行 fleetd 镜像。',
    catch: '免费版是一次性 100 美元额度，无需银行卡，并不是永久免费的机器。内存由 E2B 模板决定，而不是请求决定。免费版的沙箱约一小时后结束；公开沙箱会带内存暂停并在访问时恢复，所以链接可以继续使用。Pro 方案每月 150 美元，支持 24 小时会话和 100 个沙箱。',
  },
  huggingface: {
    size: 'Docker Spaces（新账号中为灰色不可用）',
    why: 'Space 自带公开的 https 地址，fleet 无需隧道即可调用。这正是我们关注它的原因，但请看下面的限制。',
    catch: '2026-11-13，在一个新的免费账号上，Docker 选项和 CPU Basic 硬件都是灰色的，并带有“付费”标记，所以我们无法创建。静态和 Gradio Space 免费，但无法运行 fleetd。',
  },
  northflank: {
    size: '0.1 个共享 vCPU、256 MB、2 个服务（2026-11-28 提供的免费方案）',
    why: '其定价页写着“无需银行卡”和“始终在线，不休眠”，并且提供 API。',
    catch: '2026-11-28 试用：账号和团队免费且无需银行卡，但创建服务的表单提示“创建此服务需要银行卡”（用于验证账号）。所以没有银行卡就无法运行。免费机器也很小。',
  },
  snapdeploy: {
    size: '4 个容器、0.25 vCPU、512 MB、每月 100 小时',
    why: '声称无需银行卡；可运行 Docker 镜像。',
    catch: '15 分钟没有流量就会休眠，脚本无法唤醒。其公开 API 可以用镜像创建容器，但 API 密钥无法删除容器（需在控制台中删除）。连接器根据文档编写，未实际试用。',
  },
  back4app: {
    size: '一个免费容器（第三方报告）',
    why: '评论称免费容器无需银行卡。',
    catch: '仅为第三方说法，其定价页并未提及。未试用，暂无连接器。',
  },
  railway: {
    size: '少量试用额度',
    why: '可部署 Docker 镜像，并提供 API。',
    catch: '各方说法不一：一次性 5 美元额度，有效期 30 天，之后约每月 1 美元。额度会用完，所以这是试用，不是免费。连接器根据文档编写，未实际试用。',
  },
  oracle: {
    size: '最多 4 个 Arm CPU、24 GB（厂商数据，你所在区域可能更低）',
    why: '最大的免费机器。是一整台虚拟机，因此 Docker 和 gVisor 都能用，Pod 也可以隔离。',
    catch: '需要银行卡来验证身份，且容量可能紧张。',
  },
  render: {
    size: '0.1 vCPU、512 MB',
    why: '用 Dockerfile 部署很方便。',
    catch: '我们的免费时长在 2026-11-12 用完，并且闲置 15 分钟后会休眠。',
  },
  koyeb: {
    size: '0.1 vCPU、512 MB、2 GB 磁盘，位于法兰克福或华盛顿特区',
    why: '每个组织有一个免费的 Web 服务，可运行容器镜像。',
    catch: '需要信用卡：Koyeb 为防止滥用会预授权 29 美元（见其定价 FAQ，2026-11-13）。免费机器也非常小。',
  },
  sevalla: {
    size: 'H1（0.3 CPU、0.3 GB）每月 5 美元起；host 启动的是 S1（0.5 CPU、1 GB），每月 10 美元',
    why: '可通过其 REST API（v3）把 Docker 镜像作为应用运行，自带公开的 sevalla.app 地址，有包括法兰克福在内的 20 个位置，闲置时可休眠停止计费。由 Kinsta 提供。',
    catch: '注册时需要银行卡。免费优惠是一次性 20 美元额度，一个月后过期，并不是永久免费的机器；之后 S1 每月 10 美元。连接器根据 Sevalla 的 OpenAPI 规范于 2026-12-11 编写，未实际试用。',
  },
  fly: {
    size: '小型虚拟机',
    why: '启动快，区域多。',
    catch: '创建任何机器之前都需要银行卡。',
  },
  cloudflare: {
    size: '多种容器规格',
    why: '与 fleet 运行在同一处。',
    catch: '需要付费的 Workers 方案。',
  },
};
