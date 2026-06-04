import React, { useState, useEffect } from 'react';
import {
  Card, Button, Modal, Form, Input, InputNumber, Select,
  Tag, message, Space, Popconfirm, Row, Col, Switch
} from 'antd';
import {
  PlusOutlined, EditOutlined, DeleteOutlined,
  UpOutlined, DownOutlined, CrownOutlined,
  CheckOutlined, SettingOutlined
} from '@ant-design/icons';
import request from '../utils/request';

const { Option } = Select;

function MemberLevels() {
  const [levels, setLevels] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingLevel, setEditingLevel] = useState(null);
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    loadLevels();
  }, []);

  const loadLevels = async () => {
    try {
      const response = await request.get('/member-levels');
      setLevels(response.data || []);
    } catch (error) {
      console.error('加载会员等级失败:', error);
    }
  };

  const handleAdd = () => {
    setEditingLevel(null);
    form.resetFields();
    setModalVisible(true);
  };

  const handleEdit = (record) => {
    setEditingLevel(record);
    form.setFieldsValue({
      ...record,
      conditions: record.conditions?.amount || 0
    });
    setModalVisible(true);
  };

  const handleDelete = async (id) => {
    try {
      await request.delete(`/member-levels/${id}`);
      message.success('删除成功');
      loadLevels();
    } catch (error) {
      console.error('删除失败:', error);
    }
  };

  const handleSetDefault = async (id) => {
    try {
      await request.put(`/member-levels/${id}/set-default`);
      message.success('设置默认等级成功');
      loadLevels();
    } catch (error) {
      console.error('设置默认等级失败:', error);
    }
  };

  const handleSubmit = async (values) => {
    setLoading(true);
    try {
      const levelData = {
        ...values,
        conditions: {
          amount: values.conditions || 0
        }
      };

      if (editingLevel) {
        await request.put(`/member-levels/${editingLevel._id}`, levelData);
        message.success('修改成功');
      } else {
        await request.post('/member-levels', levelData);
        message.success('添加成功');
      }
      setModalVisible(false);
      loadLevels();
    } catch (error) {
      console.error('提交失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMoveUp = (index) => {
    if (index === 0) return;
    const newLevels = [...levels];
    [newLevels[index - 1], newLevels[index]] = [newLevels[index], newLevels[index - 1]];
    setLevels(newLevels);
    updateSort(newLevels);
  };

  const handleMoveDown = (index) => {
    if (index === levels.length - 1) return;
    const newLevels = [...levels];
    [newLevels[index], newLevels[index + 1]] = [newLevels[index + 1], newLevels[index]];
    setLevels(newLevels);
    updateSort(newLevels);
  };

  const updateSort = async (newLevels) => {
    try {
      const sortData = newLevels.map((level, index) => ({
        id: level._id,
        sort: index
      }));
      await request.put('/member-levels/update-sort', { sortData });
    } catch (error) {
      console.error('更新排序失败:', error);
      loadLevels();
    }
  };

  const handleToggleStatus = async (record) => {
    try {
      const newStatus = record.status === 'active' ? 'inactive' : 'active';
      await request.put(`/member-levels/${record._id}`, { status: newStatus });
      message.success(newStatus === 'active' ? '等级已启用' : '等级已禁用');
      loadLevels();
    } catch (error) {
      console.error('更新状态失败:', error);
    }
  };

  const presetColors = [
    '#1890ff', '#52c41a', '#faad14', '#f5222d', '#722ed1',
    '#13c2c2', '#eb2f96', '#fa8c16', '#2f54eb', '#a0d911'
  ];

  return (
    <div>
      <div className="card-header">
        <div className="page-title" style={{ marginBottom: 0 }}>会员等级管理</div>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          新增等级
        </Button>
      </div>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        {levels.map((level, index) => (
          <Col span={8} key={level._id}>
            <Card
              hoverable
              style={{
                background: level.backgroundColor || '#fff',
                border: level.isDefault ? '2px solid #ff6b35' : '1px solid #f0f0f0',
                position: 'relative'
              }}
              bodyStyle={{ padding: 20 }}
            >
              {level.isDefault && (
                <Tag
                  color="#ff6b35"
                  icon={<CrownOutlined />}
                  style={{ position: 'absolute', top: 12, right: 12 }}
                >
                  默认
                </Tag>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ fontSize: 18, fontWeight: 'bold', color: level.backgroundColor ? '#fff' : '#000' }}>
                    {level.name}
                  </div>
                  <div style={{ color: level.backgroundColor ? 'rgba(255,255,255,0.8)' : '#999', fontSize: 12, marginTop: 4 }}>
                    Lv.{level.level}
                  </div>
                </div>
                <Space>
                  <Button
                    type="text"
                    size="small"
                    icon={<UpOutlined />}
                    onClick={() => handleMoveUp(index)}
                    disabled={index === 0}
                    style={{ color: level.backgroundColor ? '#fff' : undefined }}
                  />
                  <Button
                    type="text"
                    size="small"
                    icon={<DownOutlined />}
                    onClick={() => handleMoveDown(index)}
                    disabled={index === levels.length - 1}
                    style={{ color: level.backgroundColor ? '#fff' : undefined }}
                  />
                </Space>
              </div>

              <div style={{ marginTop: 16, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div style={{ color: level.backgroundColor ? 'rgba(255,255,255,0.9)' : '#666' }}>
                  <div style={{ fontSize: 12 }}>会员折扣</div>
                  <div style={{ fontSize: 20, fontWeight: 'bold', color: level.backgroundColor ? '#fff' : '#ff6b35' }}>
                    {(level.discount * 10).toFixed(1)}折
                  </div>
                </div>
                <div style={{ color: level.backgroundColor ? 'rgba(255,255,255,0.9)' : '#666' }}>
                  <div style={{ fontSize: 12 }}>积分倍率</div>
                  <div style={{ fontSize: 20, fontWeight: 'bold', color: level.backgroundColor ? '#fff' : '#faad14' }}>
                    {level.pointsMultiplier}x
                  </div>
                </div>
              </div>

              <div style={{ marginTop: 16, paddingTop: 12, borderTop: `1px dashed ${level.backgroundColor ? 'rgba(255,255,255,0.3)' : '#f0f0f0'}` }}>
                <div style={{ fontSize: 12, color: level.backgroundColor ? 'rgba(255,255,255,0.8)' : '#999' }}>
                  升级条件：累计消费 ¥{level.conditions?.amount || 0}
                </div>
              </div>

              <div style={{ marginTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Space size="small">
                  <Switch
                    size="small"
                    checked={level.status === 'active'}
                    onChange={() => handleToggleStatus(level)}
                    checkedChildren="启用"
                    unCheckedChildren="禁用"
                  />
                  {!level.isDefault && (
                    <Button
                      type="link"
                      size="small"
                      icon={<CrownOutlined />}
                      onClick={() => handleSetDefault(level._id)}
                      style={{ padding: 0, color: level.backgroundColor ? '#fff' : '#ff6b35' }}
                    >
                      设为默认
                    </Button>
                  )}
                </Space>
                <Space size="small">
                  <Button
                    type="text"
                    size="small"
                    icon={<EditOutlined />}
                    onClick={() => handleEdit(level)}
                    style={{ color: level.backgroundColor ? '#fff' : undefined }}
                  />
                  <Popconfirm
                    title="确定要删除这个等级吗？"
                    onConfirm={() => handleDelete(level._id)}
                    okText="确定"
                    cancelText="取消"
                  >
                    <Button
                      type="text"
                      size="small"
                      danger
                      icon={<DeleteOutlined />}
                      style={{ color: level.backgroundColor ? '#fff' : undefined }}
                    />
                  </Popconfirm>
                </Space>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      <Modal
        title={editingLevel ? '编辑等级' : '新增等级'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={500}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          initialValues={{
            level: 1,
            discount: 1,
            pointsMultiplier: 1,
            conditions: 0,
            status: 'active',
            backgroundColor: '#1890ff'
          }}
        >
          <Form.Item
            name="name"
            label="等级名称"
            rules={[{ required: true, message: '请输入等级名称' }]}
          >
            <Input placeholder="请输入等级名称，如：普通会员、银卡会员" />
          </Form.Item>

          <Form.Item
            name="level"
            label="等级编号"
            rules={[{ required: true, message: '请输入等级编号' }]}
          >
            <InputNumber min={1} style={{ width: '100%' }} placeholder="等级数字，如：1、2、3" />
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="discount"
                label="会员折扣"
                rules={[{ required: true, message: '请输入折扣' }]}
              >
                <InputNumber
                  min={0}
                  max={1}
                  step={0.1}
                  style={{ width: '100%' }}
                  placeholder="如：0.9表示9折"
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="pointsMultiplier"
                label="积分倍率"
                rules={[{ required: true, message: '请输入积分倍率' }]}
              >
                <InputNumber
                  min={0.5}
                  step={0.5}
                  style={{ width: '100%' }}
                  placeholder="如：2表示2倍积分"
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="conditions"
            label="升级条件（累计消费金额）"
            rules={[{ required: true, message: '请输入升级条件' }]}
          >
            <InputNumber
              min={0}
              style={{ width: '100%' }}
              placeholder="累计消费达到该金额自动升级"
              prefix="¥"
            />
          </Form.Item>

          <Form.Item
            name="backgroundColor"
            label="卡片背景色"
            rules={[{ required: true, message: '请选择背景色' }]}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {presetColors.map(color => (
                <div
                  key={color}
                  onClick={() => form.setFieldsValue({ backgroundColor: color })}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 4,
                    background: color,
                    cursor: 'pointer',
                    border: form.getFieldValue('backgroundColor') === color ? '2px solid #ff6b35' : '2px solid transparent',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  {form.getFieldValue('backgroundColor') === color && (
                    <CheckOutlined style={{ color: '#fff', fontSize: 14 }} />
                  )}
                </div>
              ))}
            </div>
          </Form.Item>

          <Form.Item
            name="status"
            label="状态"
            valuePropName="checked"
            getValueFromProps={(props) => props.value === 'active'}
            getValueFromEvent={(checked) => checked ? 'active' : 'inactive'}
          >
            <Switch checkedChildren="启用" unCheckedChildren="禁用" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading} block>
              {editingLevel ? '保存修改' : '新增等级'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default MemberLevels;
